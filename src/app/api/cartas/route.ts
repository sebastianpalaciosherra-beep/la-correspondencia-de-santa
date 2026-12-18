export const dynamic = "force-dynamic";

import { NextResponse } from 'next/server';
import { getFirestoreDb } from '@/lib/firestore';

export interface CartaPublicaItem {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string | null;
}

function serializeTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  return null;
}

export async function GET() {
  try {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection('cartas')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();

    const cartas: CartaPublicaItem[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        nombre:
          typeof data.nombre === 'string' && data.nombre.trim()
            ? data.nombre.trim()
            : 'Anónimo',
        ciudad:
          typeof data.ciudad === 'string' && data.ciudad.trim()
            ? data.ciudad.trim()
            : 'Algún lugar del mundo',
        respuesta:
          typeof data.respuesta === 'string' ? data.respuesta.trim() : '',
        createdAt: serializeTimestamp(data.createdAt),
      };
    });

    return NextResponse.json(
      { cartas },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (err) {
    console.error('[api/cartas] Error al consultar cartas en Firestore:', err);
    return NextResponse.json(
      {
        cartas: [],
        error: 'No se pudo consultar el buzón en este momento.',
      },
      {
        status: 500,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }
}
