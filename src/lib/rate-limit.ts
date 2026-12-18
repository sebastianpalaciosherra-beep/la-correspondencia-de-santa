import { randomUUID } from 'node:crypto';
import type { NextResponse } from 'next/server';

declare global {
  var __santaRateLimitBuckets: Map<string, number[]> | undefined;
  var __santaRateLimitLastSweep: number | undefined;
}

const DEFAULT_WINDOW_MS = 60_000;
const MAX_BUCKET_KEYS = 5000;
const SWEEP_INTERVAL_MS = 60_000;
export const SANTA_SESSION_COOKIE_NAME = 'santa_sid';

export interface DualRateLimitPolicy {
  namespace: 'carta' | 'santa-voz';
  maxPerSession: number;
  maxPerIp: number;
  windowMs?: number;
}

export interface DualRateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  limitScope: 'session' | 'ip' | null;
  setCookieHeader?: string;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

function parseSessionIdCookie(request: Request): string | null {
  const rawCookie = request.headers.get('cookie');
  if (!rawCookie) return null;
  const parts = rawCookie.split(';');
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=');
    if (k === SANTA_SESSION_COOKIE_NAME) {
      const value = rest.join('=').trim();
      if (/^[a-zA-Z0-9_-]{8,64}$/.test(value)) {
        return value;
      }
    }
  }
  return null;
}

function buildSessionCookieHeader(sessionId: string, request: Request): string {
  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https';
  const attrs = [
    `${SANTA_SESSION_COOKIE_NAME}=${sessionId}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=2592000',
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

function getBucketStore(): Map<string, number[]> {
  if (!globalThis.__santaRateLimitBuckets) {
    globalThis.__santaRateLimitBuckets = new Map();
  }
  return globalThis.__santaRateLimitBuckets;
}

function sweepExpiredBuckets(
  store: Map<string, number[]>,
  now: number,
  windowMs: number,
  force = false
) {
  const lastSweep = globalThis.__santaRateLimitLastSweep ?? 0;
  if (!force && now - lastSweep < SWEEP_INTERVAL_MS && store.size < MAX_BUCKET_KEYS) {
    return;
  }
  globalThis.__santaRateLimitLastSweep = now;
  const cutoff = now - windowMs;

  for (const [key, stamps] of store.entries()) {
    const fresh = stamps.filter((ts) => ts > cutoff);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      store.set(key, fresh);
    }
  }

  // Tope estricto de llaves para proteger RAM bajo ráfagas masivas
  while (store.size >= MAX_BUCKET_KEYS) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

function evaluateBucket(
  store: Map<string, number[]>,
  key: string,
  maxRequests: number,
  now: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number; stamps: number[] } {
  const windowStart = now - windowMs;
  const existing = store.get(key) ?? [];
  const fresh = existing.filter((ts) => ts > windowStart);

  if (fresh.length >= maxRequests) {
    const oldest = fresh[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    store.delete(key);
    store.set(key, fresh);
    return { allowed: false, retryAfterSec, stamps: fresh };
  }

  return { allowed: true, retryAfterSec: 0, stamps: fresh };
}

export function checkDualRateLimit(
  request: Request,
  policy: DualRateLimitPolicy
): DualRateLimitResult {
  const now = Date.now();
  const windowMs = policy.windowMs ?? DEFAULT_WINDOW_MS;
  const store = getBucketStore();
  sweepExpiredBuckets(store, now, windowMs);

  const ip = getClientIp(request);
  const existingSid = parseSessionIdCookie(request);
  const sid = existingSid ?? randomUUID();
  const setCookieHeader = existingSid
    ? undefined
    : buildSessionCookieHeader(sid, request);

  const ipKey = `${policy.namespace}:ip:${ip}`;
  const ipCheck = evaluateBucket(store, ipKey, policy.maxPerIp, now, windowMs);
  if (!ipCheck.allowed) {
    return {
      allowed: false,
      retryAfterSec: ipCheck.retryAfterSec,
      limitScope: 'ip',
      setCookieHeader,
    };
  }

  const sidKey = `${policy.namespace}:sid:${sid}`;
  const sidCheck = evaluateBucket(
    store,
    sidKey,
    policy.maxPerSession,
    now,
    windowMs
  );
  if (!sidCheck.allowed) {
    return {
      allowed: false,
      retryAfterSec: sidCheck.retryAfterSec,
      limitScope: 'session',
      setCookieHeader,
    };
  }

  // Solo registramos el timestamp cuando ambos niveles permiten la petición
  ipCheck.stamps.push(now);
  store.delete(ipKey);
  store.set(ipKey, ipCheck.stamps);

  if (existingSid) {
    sidCheck.stamps.push(now);
    store.delete(sidKey);
    store.set(sidKey, sidCheck.stamps);
  } else {
    store.set(sidKey, [now]);
  }

  return {
    allowed: true,
    retryAfterSec: 0,
    limitScope: null,
    setCookieHeader,
  };
}

export function applySessionCookie(
  response: NextResponse,
  setCookieHeader?: string
): NextResponse {
  if (setCookieHeader) {
    response.headers.append('Set-Cookie', setCookieHeader);
  }
  return response;
}

export function isTransientAiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const maybeErr = err as {
    status?: number;
    code?: number | string;
    message?: string;
  };
  if (
    maybeErr.status === 429 ||
    maybeErr.status === 500 ||
    maybeErr.status === 502 ||
    maybeErr.status === 503 ||
    maybeErr.status === 504
  ) {
    return true;
  }
  const msg = String(maybeErr.message ?? err);
  return /\b(429|500|502|503|504|RESOURCE_EXHAUSTED|INTERNAL|UNAVAILABLE|DEADLINE_EXCEEDED|ECONNRESET|ETIMEDOUT|fetch failed|network|timeout)\b/i.test(
    msg
  );
}

/** Backoff exponencial con jitter para evitar tormentas sincronizadas hacia Vertex AI. */
export function computeBackoffMs(retryIndex: number): number {
  if (retryIndex <= 0) {
    return 400 + Math.floor(Math.random() * 200);
  }
  return 1000 + Math.floor(Math.random() * 350);
}

export function sanitizeUserString(
  value: unknown,
  preserveNewlines = false
): unknown {
  if (typeof value !== 'string') return value;
  const withoutZeroWidth = value.replace(/[\u200B-\u200D\uFEFF]/g, '');
  const withoutControl = preserveNewlines
    ? withoutZeroWidth
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
        .replace(/\r\n?/g, '\n')
    : withoutZeroWidth.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ');
  return withoutControl.trim();
}
