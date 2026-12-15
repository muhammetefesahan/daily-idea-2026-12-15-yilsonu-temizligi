// Yılsonu Temizliği: hesap çekirdeği (ekrana dokunmaz, testlenir)

export const KATLAR = { ust: 'Yukarısı', orta: 'Orta', alt: 'Aşağısı' };
const KAT_SIRA = { ust: 0, orta: 1, alt: 2 };
export const EN_COK_GUN = 366;

export const sayiOku = s => {
  const t = String(s ?? '').trim().replace(/\s/g, '').replace(/dk|dakika/gi, '');
  if (!/^-?\d+([.,]\d+)?$/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
};

export function sureYaz(dk) {
  const d = Math.round(dk);
  if (d < 60) return `${d} dk`;
  const s = Math.floor(d / 60), k = d % 60;
  return k ? `${s} sa ${k} dk` : `${s} sa`;
}

// ---------- Tarih (UTC, saat dilimi kaymasın) ----------
export function tarihOku(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return null;
  const [y, a, g] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, a - 1, g));
  return t.getUTCFullYear() === y && t.getUTCMonth() === a - 1 && t.getUTCDate() === g ? t : null;
}
export const isoYaz = t => t.toISOString().slice(0, 10);
export const gunEkle = (iso, n) => { const t = tarihOku(iso); t.setUTCDate(t.getUTCDate() + n); return isoYaz(t); };
export const gunFarki = (a, b) => Math.round((tarihOku(b) - tarihOku(a)) / 86400000);
export const haftaSonuMu = iso => [0, 6].includes(tarihOku(iso).getUTCDay());
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export function tarihYaz(iso, gunAdi = true) {
  const t = tarihOku(iso);
  return `${t.getUTCDate()} ${AYLAR[t.getUTCMonth()]}${gunAdi ? ' ' + GUNLER[t.getUTCDay()] : ''}`;
}

// Bir kişinin o günkü süresi
export const kapasite = (kisi, iso) => (haftaSonuMu(iso) ? kisi.haftaSonu : kisi.haftaIci);

// ---------- Doğrulama ----------
export function kisiHatasi(k) {
  if (!String(k.ad ?? '').trim()) return 'Kişinin bir adı olmalı.';
  for (const [alan, ad] of [['haftaIci', 'Hafta içi'], ['haftaSonu', 'Hafta sonu']]) {
    if (!Number.isFinite(k[alan]) || k[alan] < 0 || k[alan] > 960) return `${ad} süresi 0 ile 960 dakika arasında olmalı.`;
  }
  return '';
}
export function gorevHatasi(g, kisiAdlari = null) {
  if (!Number.isFinite(g.dakika) || g.dakika <= 0 || g.dakika > 960) return 'Süre 1 ile 960 dakika arasında olmalı.';
  if (!(g.kat in KATLAR)) return 'Yükseklik yukarısı, orta ya da aşağısı olmalı.';
  if (g.kim && kisiAdlari && !kisiAdlari.includes(g.kim)) return `"${g.kim}" diye biri listede yok.`;
  return '';
}

// Toz yukarıdan aşağı düşer: aynı odada önce yukarısı, sonra orta, en son aşağısı.
// Odalar listedeki sırayla, aynı odada aynı yükseklikteki işler listedeki sırayla.
export function sirala(gorevler) {
  const odaSira = new Map();
  gorevler.forEach(g => { if (!odaSira.has(g.oda)) odaSira.set(g.oda, odaSira.size); });
  return gorevler.map((g, i) => ({ ...g, i }))
    .sort((a, b) => odaSira.get(a.oda) - odaSira.get(b.oda) || KAT_SIRA[a.kat] - KAT_SIRA[b.kat] || a.i - b.i);
}

// (gün, dakika) çiftlerini karşılaştır
const once = (a, b) => a.gun < b.gun || (a.gun === b.gun && a.dk < b.dk);
const enGec = (a, b) => (once(a, b) ? b : a);

// Bir kişinin, en erken "t" anından sonra bu işi bölmeden bitirebileceği ilk yer
function yerBul(kisi, imlec, t, dur, bas) {
  let { gun, dk } = enGec(imlec, t);
  for (; gun < EN_COK_GUN; gun++, dk = 0) {
    const cap = kapasite(kisi, gunEkle(bas, gun));
    if (dk + dur <= cap) return { gun, bas: dk, bit: dk + dur };
  }
  return null;
}

/**
 * Planı kurar. Her iş sırayla, onu en erken bitirebilecek kişiye verilir
 * (eşitlikte o ana kadar en az iş almış kişiye). İş günler arasında bölünmez.
 * Aynı odada aşağıdaki bir iş, o odanın daha yukarıdaki bütün işleri bitmeden başlamaz.
 */
export function planla({ kisiler, gorevler, baslangic, bitis }) {
  const sira = sirala(gorevler);
  const imlec = kisiler.map(() => ({ gun: 0, dk: 0 }));
  const yuk = kisiler.map(() => 0);
  const atamalar = [], sigmayan = [];
  const odaKatBitis = new Map(); // "oda|kat" -> en geç bitiş

  for (const g of sira) {
    // bu işten önce bitmesi gereken: aynı odanın daha yukarı katları
    let t = { gun: 0, dk: 0 };
    for (const [kat, s] of Object.entries(KAT_SIRA)) {
      if (s < KAT_SIRA[g.kat]) { const b = odaKatBitis.get(g.oda + '|' + kat); if (b) t = enGec(t, b); }
    }
    let en = null;
    kisiler.forEach((k, ki) => {
      if (g.kim && g.kim !== k.ad) return;
      const y = yerBul(k, imlec[ki], t, g.dakika, baslangic);
      if (!y) return;
      if (!en || once({ gun: y.gun, dk: y.bit }, { gun: en.gun, dk: en.bit })
        || (y.gun === en.gun && y.bit === en.bit && yuk[ki] < yuk[en.ki])) en = { ...y, ki };
    });
    if (!en) { sigmayan.push({ ...g, neden: g.kim ? `${g.kim} bir günde bu kadar zaman ayıramıyor.` : 'Kimse bir günde bu kadar zaman ayıramıyor.' }); continue; }
    imlec[en.ki] = { gun: en.gun, dk: en.bit };
    yuk[en.ki] += g.dakika;
    const anahtar = g.oda + '|' + g.kat;
    odaKatBitis.set(anahtar, enGec(odaKatBitis.get(anahtar) || { gun: 0, dk: 0 }, { gun: en.gun, dk: en.bit }));
    atamalar.push({ ...g, kisi: kisiler[en.ki].ad, ki: en.ki, gun: en.gun, tarih: gunEkle(baslangic, en.gun), bas: en.bas, bit: en.bit });
  }

  const sonGun = atamalar.length ? Math.max(...atamalar.map(a => a.gun)) : -1;
  const sonTarih = sonGun >= 0 ? gunEkle(baslangic, sonGun) : null;
  const sureGun = gunFarki(baslangic, bitis); // bitiş günü dahil son gün indisi
  const toplam = gorevler.reduce((s, g) => s + (Number.isFinite(g.dakika) ? g.dakika : 0), 0);
  // her kişinin başlangıçtan bitişe kadar ayırabileceği toplam süre
  const zaman = kisiler.map(k => { let s = 0; for (let d = 0; d <= sureGun; d++) s += kapasite(k, gunEkle(baslangic, d)); return s; });
  const zamanTop = zaman.reduce((a, b) => a + b, 0);
  const planli = yuk.reduce((a, b) => a + b, 0);

  // gün gün
  const gunler = [];
  for (let d = 0; d <= sonGun; d++) {
    const isler = atamalar.filter(a => a.gun === d).sort((a, b) => a.bas - b.bas || a.ki - b.ki);
    if (isler.length) gunler.push({ gun: d, tarih: gunEkle(baslangic, d), isler, dakika: isler.reduce((s, a) => s + a.dakika, 0) });
  }

  return {
    atamalar, sigmayan, gunler, sonTarih, toplam, planli,
    gecikme: sonGun >= 0 ? Math.max(0, sonGun - sureGun) : 0,
    yetisir: sigmayan.length === 0 && sonGun <= sureGun,
    kisiler: kisiler.map((k, ki) => ({
      ad: k.ad, dakika: yuk[ki], zaman: zaman[ki],
      pay: planli > 0 ? (yuk[ki] / planli) * 100 : 0,
      adilPay: zamanTop > 0 ? (zaman[ki] / zamanTop) * 100 : 0,
      is: atamalar.filter(a => a.ki === ki).length,
    })),
    zamanTop,
  };
}

// ---------- Örnek ----------
export const ORNEK_KISILER = [
  { ad: 'Ben', haftaIci: 60, haftaSonu: 180 },
  { ad: 'Annem', haftaIci: 90, haftaSonu: 120 },
  { ad: 'Kardeşim', haftaIci: 30, haftaSonu: 90 },
];
const G = (oda, ad, kat, dakika, kim = '') => ({ oda, ad, kat, dakika, kim });
export const ORNEK_GOREVLER = [
  G('Salon', 'Tavan köşeleri ve örümcek ağları', 'ust', 15),
  G('Salon', 'Avize ve lambaların tozu', 'ust', 20),
  G('Salon', 'Perdeleri söküp yıkamak', 'ust', 30),
  G('Salon', 'Pencere camları', 'orta', 40),
  G('Salon', 'Kitaplık ve rafların tozu', 'orta', 30),
  G('Salon', 'Kanepe altı', 'alt', 20),
  G('Salon', 'Halı süpürme', 'alt', 25),
  G('Mutfak', 'Dolap üstleri', 'ust', 20),
  G('Mutfak', 'Aspiratör filtresi', 'ust', 30),
  G('Mutfak', 'Buzdolabının içi', 'orta', 45),
  G('Mutfak', 'Fırının içi', 'orta', 40),
  G('Mutfak', 'Tezgâh ve fayanslar', 'orta', 25),
  G('Mutfak', 'Yer silme', 'alt', 15),
  G('Banyo', 'Fayans derzleri', 'orta', 40),
  G('Banyo', 'Lavabo, klozet ve ayna', 'orta', 20),
  G('Banyo', 'Yer silme', 'alt', 15),
  G('Yatak odası', 'Dolap üstü', 'ust', 15),
  G('Yatak odası', 'Gardırobu ayıklamak', 'orta', 60, 'Ben'),
  G('Yatak odası', 'Yatak altı', 'alt', 20),
  G('Balkon', 'Balkonu yıkamak', 'alt', 40),
];
