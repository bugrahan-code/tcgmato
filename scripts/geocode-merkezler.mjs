import fs from 'node:fs';
import path from 'node:path';

const OYUNLAR_DOSYA = path.join(process.cwd(), 'src', 'data', 'oyunlar.json');
const HEDEF_DOSYA = path.join(process.cwd(), 'src', 'data', 'il-merkezleri.json');

const veri = JSON.parse(fs.readFileSync(OYUNLAR_DOSYA, 'utf8'));
const iller = new Set();

// JSON içinden tüm illeri topla (tekrarları önle)
Object.values(veri.iller).flat().forEach((oyun) => {
  if (oyun.il) {
    oyun.il.split(',').forEach((il) => {
      const temizIl = il.trim();
      if (temizIl) iller.add(temizIl.toLocaleUpperCase('tr-TR'));
    });
  }
});

const koordinatlar = {};

async function sorgula(ilAdi) {
  // Nominatim'de sadece il adını ve Türkiye'yi sorgulayarak yerleşim merkezini buluyoruz
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(ilAdi + ', Türkiye')}&limit=1&featuretype=city`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'OyunHaritasi/1.0 (iletisim@email.com)',
      'Accept-Language': 'tr',
    },
  });
  const text = await res.text();
  if (!text.startsWith('[') && !text.startsWith('{')) return null;
  const data = JSON.parse(text);
  return data.length > 0 ? { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) } : null;
}

async function bul() {
  console.log(`Toplam ${iller.size} il için merkez koordinatı aranıyor...`);
  
  for (const il of iller) {
    const sonuc = await sorgula(il);
    if (sonuc) {
      koordinatlar[il] = sonuc;
      console.log(`✅ ${il} merkezi bulundu.`);
    } else {
      console.log(`⚠️ ${il} merkezi bulunamadı.`);
    }
    // Nominatim kuralları gereği saniyede 1 istek
    await new Promise((r) => setTimeout(r, 1500)); 
  }

  fs.writeFileSync(HEDEF_DOSYA, JSON.stringify(koordinatlar, null, 2), 'utf8');
  console.log(`\n🎉 İşlem tamam! ${Object.keys(koordinatlar).length} il merkezi kaydedildi.`);
}

bul();