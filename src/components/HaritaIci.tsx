'use client';

import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Tooltip, useMap, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Oyun, OyunVerisi } from '@/lib/types';
import { ilKayitlari, turkceIlAdi, ilAnahtari } from '@/lib/iller';
import ilceKoordinatJson from '@/data/ilceler-koordinat.json';
import ilMerkezleriJson from '@/data/il-merkezleri.json';

const MERKEZ: [number, number] = [39.5, 35.0]; 
const SINIRLAR: [[number, number], [number, number]] = [
  [33.0, 22.0], 
  [46.5, 48.0], 
];

const AD_ANAHTARLARI = [
  'name', 'NAME', 'Name', 'il', 'İl', 'il_adi', 'il_adı', 'IL_ADI',
  'city', 'province', 'ADM1_TR', 'ADM1', 'adi', 'AD',
];

const BOLGE_ISIMLERI = [
  { ad: 'KARADENİZ', lat: 41.0, lon: 36.0 },
  { ad: 'MARMARA', lat: 40.4, lon: 28.2 },
  { ad: 'EGE', lat: 38.4, lon: 28.0 },
  { ad: 'İÇ ANADOLU', lat: 39.2, lon: 33.5 },
  { ad: 'AKDENİZ', lat: 36.7, lon: 34.0 },
  { ad: 'DOĞU ANADOLU', lat: 39.7, lon: 42.0 },
  { ad: 'GÜNEYDOĞU ANADOLU', lat: 37.6, lon: 40.0 },
];

const BOLGE_RENKLERI: Record<string, string> = {
  'Marmara': '#fde047',       
  'Ege': '#86efac',           
  'Akdeniz': '#fdba74',       
  'İç Anadolu': '#c4b5fd',    
  'Karadeniz': '#67e8f9',     
  'Doğu Anadolu': '#fca5a5',  
  'Güneydoğu Anadolu': '#f9a8d4', 
};

// GEOJSON'DAN GELEN BOZUK İSİMLERİ DÜZELTME SÖZLÜĞÜ
const GEOJSON_ISIM_DUZELTMELERI: Record<string, string> = {
  'K. Maras': 'KAHRAMANMARAŞ',
  'Kinkkale': 'KIRIKKALE',
  'Zinguldak': 'ZONGULDAK',
  'K. Maraş': 'KAHRAMANMARAŞ',
};

function ilAdiBul(ozellikler: any): string {
  let hamAd = '';
  for (const k of AD_ANAHTARLARI) {
    const v = ozellikler?.[k];
    if (typeof v === 'string' && v.trim()) {
      hamAd = v.trim();
      break;
    }
  }
  if (!hamAd) {
    hamAd = (Object.values(ozellikler ?? {}).find((v) => typeof v === 'string') as string) ?? 'Bilinmeyen';
  }

  // Eğer haritadan gelen isim bozuksa (K. Maras vb.) sözlükten doğrusunu al
  if (GEOJSON_ISIM_DUZELTMELERI[hamAd]) {
    return GEOJSON_ISIM_DUZELTMELERI[hamAd];
  }

  return hamAd;
}

function yogunlukRengi(sayi: number): string {
  if (sayi === 0) return '#e2e8f0';
  if (sayi <= 2) return '#bfdbfe';
  if (sayi <= 5) return '#93c5fd';
  if (sayi <= 9) return '#3b82f6';
  return '#1d4ed8';
}

const bosMu = (m?: string) =>
  !m || m.trim() === '' || m.trim().toLocaleLowerCase('tr-TR').startsWith('belirtilmemiş');

function escapeHtml(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function popupHtml(kayitlar: Oyun[]): string {
  const oyunlar = kayitlar.map((o) => {
      const parcalar: string[] = [];
      if (!bosMu(o.ilce)) parcalar.push(`<span class="il-popup-ilce">${escapeHtml(o.ilce)}</span>`);
      if (!bosMu(o.materyalSinifi)) parcalar.push(`<span class="il-popup-materyal">${escapeHtml(o.materyalSinifi)}</span>`);
      if (!bosMu(o.hareketler)) parcalar.push(`<span class="il-popup-hareket">${escapeHtml(o.hareketler)}</span>`);
      
      const meta = parcalar.join('<span class="il-popup-ayrac">·</span>');
      return `<li class="il-popup-oyun">
        <div class="il-popup-oyun-baslik">${escapeHtml(o.ad)}</div>
        ${meta ? `<div class="il-popup-oyun-meta">${meta}</div>` : ''}
      </li>`;
    }).join('');

  return `<div class="il-popup-icerik">
    <ul class="il-popup-liste" style="margin-top: 0;">${oyunlar}</ul>
  </div>`;
}

const ilceKoordinatlar: Record<string, { lat: number; lon: number }> = ilceKoordinatJson;
const ilMerkezleri: Record<string, { lat: number; lon: number }> = ilMerkezleriJson;

function HaritaBoyutlandirici({ panelAcik }: { panelAcik: boolean }) {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 100);
    return () => clearTimeout(timer);
  }, [map, panelAcik]);
  return null;
}

function EtiketKatmani({ geo }: { geo: any }) {
  const map = useMap();

  useEffect(() => {
    if (!geo) return;
    const tooltips: L.Tooltip[] = [];

    const merkezSozlugu: Record<string, { lat: number; lon: number }> = {};
    Object.entries(ilMerkezleri).forEach(([il, koord]) => {
      merkezSozlugu[ilAnahtari(il)] = koord;
    });

    geo.features.forEach((feature: any) => {
      const ad = ilAdiBul(feature.properties);
      const turkceAd = turkceIlAdi(ad);
      
      const anahtar = ilAnahtari(turkceAd);
      
      let merkez = merkezSozlugu[anahtar];

      if (!merkez) {
        for (const k of Object.keys(merkezSozlugu)) {
          if (anahtar.includes(k) || k.includes(anahtar)) {
            merkez = merkezSozlugu[k];
            break;
          }
        }
      }

      if (!merkez && (anahtar === 'AFYON' || anahtar === 'AFYONKARAHISAR')) {
        merkez = merkezSozlugu['AFYON'] || merkezSozlugu['AFYONKARAHISAR'];
      }

      if (merkez) {
        const tooltip = L.tooltip({
          permanent: true,
          direction: 'center',
          className: 'il-etiketi',
          interactive: false,
        })
        .setLatLng([merkez.lat, merkez.lon])
        .setContent(turkceAd)
        .addTo(map);
        
        tooltips.push(tooltip);
      } else {
        console.warn(`Koordinat bulunamadı (JSON'da eksik): ${turkceAd}`);
      }
    });

    return () => tooltips.forEach((t) => map.removeLayer(t));
  }, [geo, map]);

  return null;
}

export default function HaritaIci({ 
  geo, 
  veri, 
  onIlSec, 
  onIlKapat,
  panelAcik
}: { 
  geo: any; 
  veri: OyunVerisi;
  onIlSec: (ad: string, kayitlar: Oyun[]) => void;
  onIlKapat: () => void;
  panelAcik: boolean;
}) {
  const [aktifIl, setAktifIl] = useState<string | null>(null);
  const [gorunumModu, setGorunumModu] = useState<'bolge' | 'oyun'>('oyun');

  const aktifIlceler = aktifIl
    ? Object.entries(ilceKoordinatlar)
        .filter(([key]) => {
          const ilKismi = key.split('|')[1];
          const aranan = aktifIl.toLocaleUpperCase('tr-TR');
          if (!ilKismi) return false;
          
          if (ilKismi.includes(aranan) || aranan.includes(ilKismi)) return true;
          if (ilKismi === 'AFYON' && aranan === 'AFYONKARAHİSAR') return true;
          if (ilKismi === 'AFYONKARAHİSAR' && aranan === 'AFYON') return true;
          return false;
        })
        .map(([key, koord]) => ({ ad: key.split('|')[0], ...koord }))
    : [];

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-4 right-4 z-[1000] flex bg-white rounded-lg shadow-md overflow-hidden border border-slate-200">
        <button
          onClick={() => setGorunumModu('oyun')}
          className={`px-4 py-2 text-sm font-semibold transition-colors ${
            gorunumModu === 'oyun' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Yoğunluk
        </button>
        <button
          onClick={() => setGorunumModu('bolge')}
          className={`px-4 py-2 text-sm font-semibold transition-colors ${
            gorunumModu === 'bolge' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Bölgesel
        </button>
      </div>

      <MapContainer
        center={MERKEZ}
        zoom={6}
        minZoom={6}
        maxZoom={10}
        maxBounds={SINIRLAR}
        maxBoundsViscosity={1.0}
        inertia={false} 
        bounceAtZoomLimits={false}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />
        
        <HaritaBoyutlandirici panelAcik={panelAcik} />

        {gorunumModu === 'oyun' && <EtiketKatmani geo={geo} />}

        <GeoJSON
          data={geo}
          style={(feature) => {
            const ad = ilAdiBul(feature?.properties);
            const turkceAd = turkceIlAdi(ad);
            const sayi = ilKayitlari(veri, ad).length;
            
            let bolgeAdi = '';
            for (const kayitlar of Object.values(veri.iller)) {
              const kayit = kayitlar.find((k) => k.il.includes(turkceAd.toLocaleUpperCase('tr-TR')) || turkceAd.toLocaleUpperCase('tr-TR').includes(k.il));
              if (kayit) { bolgeAdi = kayit.bolge; break; }
            }

            if (gorunumModu === 'bolge') {
              return {
                fillColor: BOLGE_RENKLERI[bolgeAdi] || '#e2e8f0',
                fillOpacity: 0.55, 
                color: '#64748b', 
                weight: 1,
              };
            } else {
              return {
                fillColor: yogunlukRengi(sayi),
                fillOpacity: 0.75,
                color: '#ffffff',
                weight: 1.2,
              };
            }
          }}
          onEachFeature={(feature, layer) => {
            const ad = ilAdiBul(feature?.properties);
            const turkceAd = turkceIlAdi(ad);
            const kayitlar = ilKayitlari(veri, ad);

            if (kayitlar.length === 0) return;

            layer.bindPopup(popupHtml(kayitlar), {
              maxWidth: 600, 
              minWidth: 400, 
              className: 'il-popup',
              closeButton: true,
              autoPan: false, 
              offset: [0, 40], 
            });

            layer.on('popupopen', () => {
              setAktifIl(turkceAd);
              onIlSec(turkceAd, kayitlar);
            });
            
            layer.on('popupclose', () => {
              setAktifIl(null);
              onIlKapat();
            });

            const path = layer as any;
            layer.on('mouseover', () => path.setStyle?.({ weight: 3, color: '#0f172a' }));
            layer.on('mouseout', () => {
               if (gorunumModu === 'bolge') {
                 path.setStyle?.({ weight: 1, color: '#64748b' });
               } else {
                 path.setStyle?.({ weight: 1.2, color: '#ffffff' });
               }
            });
          }}
        />

        {gorunumModu === 'bolge' && BOLGE_ISIMLERI.map((bolge) => (
          <Marker
            key={bolge.ad}
            position={[bolge.lat, bolge.lon]}
            icon={L.divIcon({
              className: 'bolge-ismi aktif',
              html: bolge.ad,
              iconSize: [150, 20],
              iconAnchor: [75, 10],
            })}
            interactive={false}
          />
        ))}

        {aktifIlceler.map((ilce, idx) => (
          <CircleMarker
            key={`${ilce.ad}-${idx}`}
            center={[ilce.lat, ilce.lon]}
            radius={5}
            pathOptions={{
              fillColor: '#ef4444',
              fillOpacity: 1,
              color: '#ffffff', 
              weight: 2,
            }}
          >
            <Tooltip direction="top" offset={[0, -10]} className="ilce-tooltip">
              {ilce.ad}
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}