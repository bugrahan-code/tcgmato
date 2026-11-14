import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

const KOK = process.cwd();
const KAYNAK_DOSYA = path.join(KOK, 'data', 'oyunlar.xlsx');
const HEDEF_DOSYA = path.join(KOK, 'src', 'data', 'oyunlar.json');

const HARF = { 'İ': 'I', 'I': 'I', 'Ş': 'S', 'Ğ': 'G', 'Ü': 'U', 'Ö': 'O', 'Ç': 'C', 'Â': 'A', 'Î': 'I', 'Û': 'U', 'Ô': 'O' };
const sadelestir = (m) =>
  String(m ?? '')
    .toLocaleUpperCase('tr-TR')
    .replace(/[İIŞĞÜÖÇÂÎÛÔ]/g, (h) => HARF[h] ?? h)
    .replace(/[^A-Z0-9]/g, '');
const temizle = (m) => String(m ?? '').replace(/\s+/g, ' ').trim();

const cellDeger = (v) => {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') {
    if ('text' in v) return String(v.text);
    if ('result' in v) return String(v.result ?? '');
    if ('richText' in v && Array.isArray(v.richText)) return v.richText.map((r) => r.text).join('');
    if ('hyperlink' in v) return String(v.text ?? '');
  }
  return String(v);
};

if (!fs.existsSync(KAYNAK_DOSYA)) {
  if (fs.existsSync(HEDEF_DOSYA)) {
    console.warn('data/oyunlar.xlsx yok, mevcut JSON korunuyor.');
    process.exit(0);
  }
  console.error('data/oyunlar.xlsx bulunamadı.');
  process.exit(1);
}

const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(KAYNAK_DOSYA);

const sheet =
  workbook.getWorksheet('Oyun Veri Kaydı') ?? workbook.worksheets[0];

if (!sheet) {
  console.error('Excel içinde sayfa bulunamadı.');
  process.exit(1);
}

const ham = [];
sheet.eachRow({ includeEmpty: false }, (row) => {
  const degerler = Array.isArray(row.values) ? row.values.slice(1) : [];
  ham.push(degerler.map(cellDeger));
});

const baslikSatiri = ham.findIndex((s) =>
  s.some((h) => sadelestir(h).includes('OYUNADI'))
);
if (baslikSatiri < 0) {
  console.error('Başlık satırı bulunamadı (Oyun Adı kolonu yok).');
  process.exit(1);
}

const basliklar = ham[baslikSatiri].map(sadelestir);
const tam = (ad) => basliklar.indexOf(ad);
const bul = (...onekler) => {
  for (const o of onekler) {
    const i = basliklar.findIndex((b) => b.startsWith(o));
    if (i >= 0) return i;
  }
  return -1;
};

const K = {
  ad: tam('OYUNADI'),
  il: tam('IL'),
  ilce: bul('ILCE'),
  bolge: bul('COGRAFIBOLGE'),
  kaynak: bul('KAYNAKADI'),
  yil: bul('YAYINDERLEME'),
  sayfa: bul('SAYFANO'),
  alan: bul('OYNAMDIGI'),
  alanTuru: tam('ALANTURU'),
  materyaller: bul('KULLANILANMATERYAL'),
  materyalSinifi: bul('MATERYALSINIF'),
  hareketler: bul('OYUNBICIMI'),
  zaman: bul('OYNANMAZAMANI'),
};

const iller = {};
const kayitlar = [];
let sayac = 0;

for (let i = baslikSatiri + 1; i < ham.length; i++) {
  const satir = ham[i];
  if (!satir) continue;

  const ad = temizle(satir[K.ad]);
  if (!ad) continue;

  const ilListesi = temizle(satir[K.il])
    .split(/[,\/;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (ilListesi.length === 0) continue;

  sayac += 1;
  const kayit = {
    id: sayac,
    ad,
    il: ilListesi.join(', '),
    ilce: temizle(satir[K.ilce]),
    bolge: temizle(satir[K.bolge]),
    kaynak: temizle(satir[K.kaynak]),
    yil: temizle(satir[K.yil]),
    sayfa: temizle(satir[K.sayfa]),
    alan: temizle(satir[K.alan]),
    alanTuru: temizle(satir[K.alanTuru]),
    materyaller: temizle(satir[K.materyaller]),
    materyalSinifi: temizle(satir[K.materyalSinifi]),
    hareketler: temizle(satir[K.hareketler]),
    zaman: temizle(satir[K.zaman]),
  };

  kayitlar.push(kayit);

  for (const il of ilListesi) {
    const anahtar = sadelestir(il);
    (iller[anahtar] ??= []).push(kayit);
  }
}

for (const anahtar of Object.keys(iller)) {
  iller[anahtar].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
}

const cikti = {
  meta: {
    olusturma: new Date().toISOString(),
    toplamKayit: kayitlar.length,
    ilSayisi: Object.keys(iller).length,
    kaynaklar: [...new Set(kayitlar.map((k) => k.kaynak))],
  },
  iller,
};

fs.mkdirSync(path.dirname(HEDEF_DOSYA), { recursive: true });
fs.writeFileSync(HEDEF_DOSYA, JSON.stringify(cikti, null, 2), 'utf8');

console.log(`${cikti.meta.toplamKayit} kayıt, ${cikti.meta.ilSayisi} il → src/data/oyunlar.json`);