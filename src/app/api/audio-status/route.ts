import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export interface AudioTrackMeta {
  id: 'suave' | 'festiva';
  filename: string;
  url: string;
  labelEs: string;
  labelEn: string;
}

const TRACK_SPECS: Array<{
  id: 'suave' | 'festiva';
  bases: string[];
  labelEs: string;
  labelEn: string;
}> = [
  {
    id: 'suave',
    bases: ['navidad-suave.mp3', 'navidad-suave.mpeg', 'navidad-suave.wav'],
    labelEs: 'Navidad Acústica · Suave',
    labelEn: 'Cozy Acoustic Christmas',
  },
  {
    id: 'festiva',
    bases: ['navidad-festiva.mp3', 'navidad-festiva.mpeg', 'navidad-festiva.wav'],
    labelEs: 'Guitarra Festiva · Alegre',
    labelEn: 'Festive Holiday Guitar',
  },
];

export async function GET() {
  const audioDir = path.join(process.cwd(), 'public', 'audio');
  const tracks: AudioTrackMeta[] = [];

  for (const spec of TRACK_SPECS) {
    const found = spec.bases.find((file) =>
      fs.existsSync(path.join(audioDir, file))
    );
    if (found) {
      tracks.push({
        id: spec.id,
        filename: found,
        url: `/audio/${found}`,
        labelEs: spec.labelEs,
        labelEn: spec.labelEn,
      });
    }
  }

  return NextResponse.json(
    {
      available: tracks.length > 0,
      tracks,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
