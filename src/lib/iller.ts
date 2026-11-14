import type { Oyun, OyunVerisi } from './types';

const HARF: Record<string, string> = {
  'İ': 'I', 'I': 'I', 'Ş': 'S', 'Ğ': 'G', 'Ü': 'U',
  'Ö': 'O', 'Ç': 'C', 'Â': 'A', 'Î': 'I', 'Û': 'U', 'Ô': 'O',
};

/** "Afyonkarahisar" / "AFYON" / "afyon" → "AFYON" gibi tek biçime indirger */
export function ilAnahtari(metin: string): string {
  return String(metin ?? '')
    .toLocaleUpperCase('tr-TR')
    .replace(/[İIŞĞÜÖÇÂÎÛÔ]/g, (h) => HARF[h] ?? h)
    .replace(/[^A-Z0-9]/g, '');
}

/** Haritadaki ad ile Excel'deki ad farklıysa burada eşleştir */
const ESLESTIRME: Record<string, string> = {
  AFYONKARAHISAR: 'AFYON',
};

export function ilKayitlari(veri: OyunVerisi, ilAdi: string): Oyun[] {
  const anahtar = ilAnahtari(ilAdi);
  const aday = ESLESTIRME[anahtar] ?? anahtar;

  if (veri.iller[aday]) return veri.iller[aday];

  for (const [k, kayitlar] of Object.entries(veri.iller)) {
    if (ESLESTIRME[k] === anahtar) return kayitlar;
  }
  return [];
}

/** 81 ilin Türkçe (doğru karakterli) adları */
const TURKCE_IL_ADLARI: Record<string, string> = {
  ADANA: 'Adana',
  ADIYAMAN: 'Adıyaman',
  AFYONKARAHISAR: 'Afyonkarahisar',
  AGRI: 'Ağrı',
  AKSARAY: 'Aksaray',
  AMASYA: 'Amasya',
  ANKARA: 'Ankara',
  ANTALYA: 'Antalya',
  ARDAHAN: 'Ardahan',
  ARTVIN: 'Artvin',
  AYDIN: 'Aydın',
  BALIKESIR: 'Balıkesir',
  BARTIN: 'Bartın',
  BATMAN: 'Batman',
  BAYBURT: 'Bayburt',
  BILECIK: 'Bilecik',
  BINGOL: 'Bingöl',
  BITLIS: 'Bitlis',
  BOLU: 'Bolu',
  BURDUR: 'Burdur',
  BURSA: 'Bursa',
  CANAKKALE: 'Çanakkale',
  CANKIRI: 'Çankırı',
  CORUM: 'Çorum',
  DENIZLI: 'Denizli',
  DIYARBAKIR: 'Diyarbakır',
  DUZCE: 'Düzce',
  EDIRNE: 'Edirne',
  ELAZIG: 'Elazığ',
  ERZINCAN: 'Erzincan',
  ERZURUM: 'Erzurum',
  ESKISEHIR: 'Eskişehir',
  GAZIANTEP: 'Gaziantep',
  GIRESUN: 'Giresun',
  GUMUSHANE: 'Gümüşhane',
  HAKKARI: 'Hakkari',
  HATAY: 'Hatay',
  IGDIR: 'Iğdır',
  ISPARTA: 'Isparta',
  ISTANBUL: 'İstanbul',
  IZMIR: 'İzmir',
  KAHRAMANMARAS: 'Kahramanmaraş',
  KARABUK: 'Karabük',
  KARAMAN: 'Karaman',
  KARS: 'Kars',
  KASTAMONU: 'Kastamonu',
  KAYSERI: 'Kayseri',
  KIRIKKALE: 'Kırıkkale',
  KIRKLARELI: 'Kırklareli',
  KIRSEHIR: 'Kırşehir',
  KILIS: 'Kilis',
  KOCAELI: 'Kocaeli',
  KONYA: 'Konya',
  KUTAHYA: 'Kütahya',
  MALATYA: 'Malatya',
  MANISA: 'Manisa',
  MARDIN: 'Mardin',
  MERSIN: 'Mersin',
  MUGLA: 'Muğla',
  MUS: 'Muş',
  NEVSEHIR: 'Nevşehir',
  NIGDE: 'Niğde',
  ORDU: 'Ordu',
  OSMANIYE: 'Osmaniye',
  RIZE: 'Rize',
  SAKARYA: 'Sakarya',
  SAMSUN: 'Samsun',
  SIIRT: 'Siirt',
  SINOP: 'Sinop',
  SIVAS: 'Sivas',
  SANLIURFA: 'Şanlıurfa',
  SIRNAK: 'Şırnak',
  TEKIRDAG: 'Tekirdağ',
  TOKAT: 'Tokat',
  TRABZON: 'Trabzon',
  TUNCELI: 'Tunceli',
  USAK: 'Uşak',
  VAN: 'Van',
  YALOVA: 'Yalova',
  YOZGAT: 'Yozgat',
  ZONGULDAK: 'Zonguldak',
};

/** "Istanbul" / "İSTANBUL" / "istanbul" → "İstanbul" */
export function turkceIlAdi(ad: string): string {
  return TURKCE_IL_ADLARI[ilAnahtari(ad)] ?? ad;
}