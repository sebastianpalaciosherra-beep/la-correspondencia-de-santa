import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: 'correspondencia-santa',
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
