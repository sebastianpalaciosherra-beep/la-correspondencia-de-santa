import { listarCartas } from '@/lib/santa';
import { CorreoDeSantaApp } from '@/components/ui/CorreoDeSantaApp';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const { cartas, totalHoy } = listarCartas(24);
  return <CorreoDeSantaApp initialLetters={cartas} initialTotal={totalHoy} />;
}
