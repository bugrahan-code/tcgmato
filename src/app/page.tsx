import HaritaBolumu from '@/components/HaritaBolumu';
import veriJson from '@/data/oyunlar.json';
import type { OyunVerisi } from '@/lib/types';

const veri = veriJson as unknown as OyunVerisi;

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="mx-auto max-w-6xl px-4 py-6">
        <HaritaBolumu veri={veri} />
      </section>
    </main>
  );
}