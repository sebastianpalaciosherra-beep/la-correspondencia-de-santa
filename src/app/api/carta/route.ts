import { NextResponse } from 'next/server';
import { FieldValue, getFirestoreDb } from '@/lib/firestore';
import {
  applySessionCookie,
  checkDualRateLimit,
  sanitizeUserString,
} from '@/lib/rate-limit';
import {
  cartaInputSchema,
  crearCartaYRespuesta,
  destelloPatchSchema,
  incrementarDestello,
  listarCartas,
  looksLikeEnglishText,
} from '@/lib/santa';

function preferEnglishResponse(request: Request, body?: unknown): boolean {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const cartaText = (body as { carta?: unknown }).carta;
    if (typeof cartaText === 'string' && cartaText.trim()) {
      return looksLikeEnglishText(cartaText);
    }
  }
  const acceptLang = request.headers.get('accept-language') ?? '';
  return /^en\b/i.test(acceptLang.trim());
}

export async function GET() {
  const data = listarCartas(24);
  return NextResponse.json(data, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: Request) {
  const rate = checkDualRateLimit(request, {
    namespace: 'carta',
    maxPerSession: 6,
    maxPerIp: 40,
  });
  if (!rate.allowed) {
    const isEn = preferEnglishResponse(request);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? `The elves are delivering lots of mail right now. Please wait ${rate.retryAfterSec}s before sending another letter.`
            : `Los elfos están entregando muchas cartas en este momento. Espera ${rate.retryAfterSec}s antes de enviar otra carta.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rate.retryAfterSec),
            'Cache-Control': 'no-store',
          },
        }
      ),
      rate.setCookieHeader
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const isEn = preferEnglishResponse(request);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'The request body must be valid JSON.'
            : 'El cuerpo de la petición debe ser JSON válido.',
        },
        { status: 400 }
      ),
      rate.setCookieHeader
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const isEn = preferEnglishResponse(request);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'Invalid letter payload. Please provide name, city, and letter.'
            : 'Formato de carta inválido. Envía un objeto con tu nombre, ciudad y carta.',
        },
        { status: 400 }
      ),
      rate.setCookieHeader
    );
  }

  const parsed = cartaInputSchema.safeParse(body);
  if (!parsed.success) {
    const isEn = preferEnglishResponse(request, body);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'Please review your name, city, and letter (min 5, max 500 characters) before sealing.'
            : 'Revisa tu nombre, ciudad y carta (mínimo 5, máximo 500 caracteres) antes de sellarla.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      ),
      rate.setCookieHeader
    );
  }

  const result = await crearCartaYRespuesta(parsed.data);

  try {
    const db = getFirestoreDb();
    const rawNombre = sanitizeUserString(result.carta.nombre, false);
    const rawCiudad = sanitizeUserString(result.carta.ciudad, false);
    const rawCarta = sanitizeUserString(result.carta.carta, true);

    const nombre =
      typeof rawNombre === 'string' && rawNombre.trim()
        ? rawNombre.trim().slice(0, 80)
        : 'Anónimo';
    const ciudad =
      typeof rawCiudad === 'string' && rawCiudad.trim()
        ? rawCiudad.trim().slice(0, 80)
        : 'Algún lugar del mundo';
    const carta =
      typeof rawCarta === 'string' ? rawCarta.trim().slice(0, 500) : '';
    const respuesta =
      typeof result.carta.respuesta.mensaje === 'string'
        ? result.carta.respuesta.mensaje.trim()
        : '';

    await db.collection('cartas').add({
      nombre,
      ciudad,
      carta,
      respuesta,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[api/carta] Error al guardar carta en Firestore:', err);
  }

  return applySessionCookie(
    NextResponse.json(
      {
        ...result,
        respuesta: result.carta.respuesta.mensaje,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    ),
    rate.setCookieHeader
  );
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'El cuerpo de la petición debe ser JSON válido.' },
      { status: 400 }
    );
  }

  const parsed = destelloPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Identificador de carta inválido.' },
      { status: 400 }
    );
  }

  const updated = incrementarDestello(parsed.data.id);
  if (!updated) {
    return NextResponse.json(
      { error: 'Carta no encontrada.' },
      { status: 404 }
    );
  }

  return NextResponse.json(updated, { status: 200 });
}
