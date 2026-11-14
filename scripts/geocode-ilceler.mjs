import fs from 'node:fs';
import path from 'node:path';

const OYUNLAR_DOSYA = path.join(process.cwd(), 'src', 'data', 'oyunlar.json');
const HEDEF_DOSYA = path.join(process.cwd(), 'src', 'data', 'ilceler-koordinat.json');

const veri = JSON.parse(fs.readFileSync(OYUNLAR_DOSYA, 'utf8'));
const ilceler = new Set();

// JSON içinden tüm il ve ilçeleri topla
Object.values(veri.iller).flat().forEach((oyun) => {
  if (oyun.ilce && !oyun.ilce.toLowerCase().startsWith('belirtilmemiş')) {
    // Köy, Mahalle gibi ekleri ve / - işaretlerini temizle
    let temizIlce = oyun.ilce.split('/')[0].split('-')[0].replace('Köyü', '').trim();
    ilceler.add(`${temizIlce}|${oyun.il}`);
  }
});

const koordinatlar = {};

// Nominatim'e sorgu atan yardımcı fonksiyon
async function sorgula(metin) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(metin)}&limit=1`;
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
  console.log(`Toplam ${ilceler.size} farklı ilçe için koordinat aranıyor...`);
  
  for (const item of ilceler) {
    const [ilce, il] = item.split('|');
    let bulundu = false;

    // 1. DENEME: Tam adıyla ara (Örn: "Amasra Cumayanı, Bartın")
    let sonuc = await sorgula(`${ilce}, ${il}, Türkiye`);
    
    // 2. DENEME: Bulunamazsa, ilk kelimeyi alıp ara (Örn: "Amasra, Bartın")
    if (!sonuc && ilce.includes(' ')) {
      const ilkKelime = ilce.split(' ')[0];
      sonuc = await sorgula(`${ilkKelime}, ${il}, Türkiye`);
    }

    // 3. DENEME: Hala bulunamazsa, son kelimeyi alıp ara (Örn: "Cumayanı, Bartın")
    if (!sonuc && ilce.includes(' ')) {
      const kelimeler = ilce.split(' ');
      const sonKelime = kelimeler[kelimeler.length - 1];
      sonuc = await sorgula(`${sonKelime}, ${il}, Türkiye`);
    }

    if (sonuc) {
      koordinatlar[item] = sonuc;
      console.log(`✅ ${ilce} (${il}) bulundu.`);
    } else {
      console.log(`⚠️ ${ilce} (${il}) BULUNAMADI. (Haritada noktası çıkmayacak)`);
    }

    // Nominatim kuralları gereği saniyede 1 istek (1.5 saniye bekliyoruz)
    await new Promise((r) => setTimeout(r, 1500)); 
  }

  fs.writeFileSync(HEDEF_DOSYA, JSON.stringify(koordinatlar, null, 2), 'utf8');
  console.log(`\n🎉 İşlem tamam! ${Object.keys(koordinatlar).length} ilçe kaydedildi.`);
}

bul();