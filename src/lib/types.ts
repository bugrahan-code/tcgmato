export type Oyun = {
  id: number;
  ad: string;
  il: string;
  ilce: string;
  bolge: string;
  kaynak: string;
  yil: string;
  sayfa: string;
  alan: string;
  alanTuru: string;
  materyaller: string;
  materyalSinifi: string;
  hareketler: string;
  zaman: string;
};

export type OyunVerisi = {
  meta: {
    olusturma: string;
    toplamKayit: number;
    ilSayisi: number;
    kaynaklar: string[];
  };
  iller: Record<string, Oyun[]>;
};