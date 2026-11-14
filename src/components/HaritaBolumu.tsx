'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { Oyun, OyunVerisi } from '@/lib/types';

const HaritaIci = dynamic(() => import('./HaritaIci'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-slate-500">
      Harita yükleniyor…
    </div>
  ),
});

type SeciliVeri = { ad: string; kayitlar: Oyun[] } | null;

export default function HaritaBolumu({ veri }: { veri: OyunVerisi }) {
  const [geo, setGeo] = useState<any>(null);
  const [hata, setHata] = useState(false);
  const [secili, setSecili] = useState<SeciliVeri>(null);

  useEffect(() => {
    let iptal = false;
    fetch('/turkiye-il.geojson')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (!iptal) setGeo(json);
      })
      .catch(() => {
        if (!iptal) setHata(true);
      });
    return () => { iptal = true; };
  }, []);

  const bosMu = (m?: string) =>
    !m || m.trim() === '' || m.trim().toLocaleLowerCase('tr-TR').startsWith('belirtilmemiş');

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
              {/* HEADER */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-slate-500">
            Geleneksel Çocuk Oyunları Haritası
          </h1>
        </div>
      </header>

      {/* İÇERİK: Sol Harita, Sağ Panel (Yan Yana) */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* SOL: HARİTA ALANI */}
        <div className="relative flex-1 h-full">
          {hata ? (
            <div className="flex h-full items-center justify-center p-6 text-sm text-red-700">
              Harita verisi yüklenemedi.
            </div>
          ) : geo ? (
            <HaritaIci 
              geo={geo} 
              veri={veri} 
              onIlSec={(ad, kayitlar) => setSecili({ ad, kayitlar })} 
              onIlKapat={() => setSecili(null)} 
              panelAcik={!!secili} // Haritaya panelin açık olduğunu bildiriyoruz
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Harita verisi yükleniyor…
            </div>
          )}
        </div>
        {/* SAĞ: DETAY PANELİ */}
        {secili && (
          <div className="w-[340px] max-w-[50%] shrink-0 border-l border-slate-200 bg-white flex flex-col z-20 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-500">{secili.ad}</h2>
                <span className="text-xs font-semibold text-slate-500">
                  ({secili.kayitlar.length} Kayıt)
                </span>
              </div>
              <button 
                onClick={() => setSecili(null)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {secili.kayitlar.map((oyun, idx) => (
                <div key={idx} className="p-5 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                  <h3 className="font-bold text-slate-500 text-base">{oyun.ad}</h3>
                  
                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    {!bosMu(oyun.ilce) && (
                      <p><span className="font-medium text-slate-400">İlçe:</span> {oyun.ilce}</p>
                    )}
                    {!bosMu(oyun.materyaller) && (
                      <p><span className="font-medium text-slate-400">Materyaller:</span> {oyun.materyaller}</p>
                    )}
                    {!bosMu(oyun.materyalSinifi) && (
                      <p><span className="font-medium text-slate-400">Materyal Türü:</span> {oyun.materyalSinifi}</p>
                    )}
                    {!bosMu(oyun.hareketler) && (
                      <p><span className="font-medium text-slate-400">Hareketler:</span> {oyun.hareketler}</p>
                    )}
                    {!bosMu(oyun.zaman) && (
                      <p><span className="font-medium text-slate-400">Zaman:</span> {oyun.zaman}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}