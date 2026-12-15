import assert from 'node:assert/strict';
import {
  sayiOku, sureYaz, tarihOku, gunEkle, gunFarki, haftaSonuMu, tarihYaz, kapasite,
  kisiHatasi, gorevHatasi, sirala, planla, ORNEK_KISILER, ORNEK_GOREVLER, KATLAR,
} from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
let tohum = 1512;
const rast = () => ((tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648);
const G = (oda, ad, kat, dakika, kim = '') => ({ oda, ad, kat, dakika, kim });

// Bir planın bütün kurallara uyduğunu denetler
function denetle(girdi, p) {
  const { kisiler, gorevler, baslangic } = girdi;
  // her iş ya bir kez planlandı ya da sığmayanlarda
  const sayi = new Map();
  for (const a of [...p.atamalar, ...p.sigmayan]) sayi.set(a.i, (sayi.get(a.i) || 0) + 1);
  assert.equal(sayi.size, gorevler.length);
  for (const v of sayi.values()) assert.equal(v, 1);
  for (const a of p.atamalar) {
    const k = kisiler[a.ki];
    assert.equal(a.bit - a.bas, gorevler[a.i].dakika, 'süre korunur');
    assert.ok(a.bas >= 0 && a.bit <= kapasite(k, gunEkle(baslangic, a.gun)), 'günlük süre aşılmaz');
    if (gorevler[a.i].kim) assert.equal(a.kisi, gorevler[a.i].kim, 'zorunlu kişi');
  }
  // aynı kişinin aynı gündeki işleri üst üste binmez
  for (let ki = 0; ki < kisiler.length; ki++) {
    const l = p.atamalar.filter(a => a.ki === ki).sort((a, b) => a.gun - b.gun || a.bas - b.bas);
    for (let j = 1; j < l.length; j++) if (l[j].gun === l[j - 1].gun) assert.ok(l[j].bas >= l[j - 1].bit, 'çakışma');
  }
  // toz kuralı: aynı odada aşağıdaki iş, yukarıdakiler bitmeden başlamaz
  const sira = { ust: 0, orta: 1, alt: 2 };
  for (const a of p.atamalar) for (const b of p.atamalar) {
    if (a.oda === b.oda && sira[a.kat] < sira[b.kat]) {
      assert.ok(a.gun < b.gun || (a.gun === b.gun && a.bit <= b.bas), `${a.ad} → ${b.ad}`);
    }
  }
  // yükler toplamı
  assert.equal(p.kisiler.reduce((s, k) => s + k.dakika, 0), p.atamalar.reduce((s, a) => s + a.dakika, 0));
}

kontrol('sayı ve süre yazımı', () => {
  assert.equal(sayiOku('45'), 45);
  assert.equal(sayiOku('45 dk'), 45);
  assert.equal(sayiOku('1,5'), 1.5);
  assert.ok(Number.isNaN(sayiOku('abc')));
  assert.ok(Number.isNaN(sayiOku('')));
  assert.equal(sureYaz(45), '45 dk');
  assert.equal(sureYaz(60), '1 sa');
  assert.equal(sureYaz(135), '2 sa 15 dk');
});

kontrol('tarihler', () => {
  assert.equal(tarihOku('2026-02-30'), null);
  assert.equal(tarihOku('abc'), null);
  assert.equal(gunEkle('2026-12-30', 3), '2027-01-02');
  assert.equal(gunFarki('2026-12-15', '2026-12-31'), 16);
  assert.equal(haftaSonuMu('2026-12-19'), true);  // Cumartesi
  assert.equal(haftaSonuMu('2026-12-20'), true);  // Pazar
  assert.equal(haftaSonuMu('2026-12-15'), false); // Salı
  assert.equal(tarihYaz('2026-12-15'), '15 Aralık Salı');
  assert.equal(kapasite({ haftaIci: 30, haftaSonu: 90 }, '2026-12-19'), 90);
});

kontrol('doğrulama', () => {
  assert.equal(kisiHatasi({ ad: 'Ben', haftaIci: 60, haftaSonu: 0 }), '');
  assert.match(kisiHatasi({ ad: ' ', haftaIci: 60, haftaSonu: 60 }), /adı/);
  assert.match(kisiHatasi({ ad: 'x', haftaIci: -1, haftaSonu: 60 }), /Hafta içi/);
  assert.match(kisiHatasi({ ad: 'x', haftaIci: 1, haftaSonu: NaN }), /Hafta sonu/);
  assert.equal(gorevHatasi(G('a', 'b', 'ust', 10)), '');
  assert.match(gorevHatasi(G('a', 'b', 'ust', 0)), /Süre/);
  assert.match(gorevHatasi(G('a', 'b', 'tavan', 10)), /Yükseklik/);
  assert.match(gorevHatasi(G('a', 'b', 'alt', 10, 'Ali'), ['Ben']), /Ali/);
  assert.deepEqual(Object.keys(KATLAR), ['ust', 'orta', 'alt']);
});

kontrol('sıralama: odalar sırayla, oda içinde yukarıdan aşağı', () => {
  const s = sirala([G('A', '1', 'alt', 1), G('B', '2', 'ust', 1), G('A', '3', 'ust', 1), G('A', '4', 'orta', 1), G('A', '5', 'ust', 1)]);
  assert.deepEqual(s.map(g => g.ad), ['3', '5', '4', '1', '2']);
});

kontrol('tek kişi: işler sırayla ve günlük süreye sığacak şekilde dizilir', () => {
  const girdi = {
    kisiler: [{ ad: 'Ben', haftaIci: 60, haftaSonu: 60 }],
    gorevler: [G('A', 'a', 'ust', 40), G('A', 'b', 'orta', 30), G('A', 'c', 'alt', 20)],
    baslangic: '2026-12-15', bitis: '2026-12-31',
  };
  const p = planla(girdi);
  denetle(girdi, p);
  // 40 ilk gün; 30 sığmaz, ikinci gün; 20 ikinci günün kalanına sığar
  assert.deepEqual(p.atamalar.map(a => [a.ad, a.gun, a.bas]), [['a', 0, 0], ['b', 1, 0], ['c', 1, 30]]);
  assert.equal(p.sonTarih, '2026-12-16');
  assert.equal(p.yetisir, true);
  assert.equal(p.gunler.length, 2);
  assert.equal(p.kisiler[0].pay, 100);
});

kontrol('toz kuralı ikinci kişiyi bekletir', () => {
  // iki kişi; "yer" işi, aynı odadaki "tavan" bitmeden başlayamaz
  const girdi = {
    kisiler: [{ ad: 'A', haftaIci: 120, haftaSonu: 120 }, { ad: 'B', haftaIci: 120, haftaSonu: 120 }],
    gorevler: [G('Oda', 'tavan', 'ust', 50), G('Oda', 'yer', 'alt', 30), G('Başka', 'cam', 'orta', 30)],
    baslangic: '2026-12-15', bitis: '2026-12-31',
  };
  const p = planla(girdi);
  denetle(girdi, p);
  const yer = p.atamalar.find(a => a.ad === 'yer');
  assert.ok(yer.bas >= 50, 'yer, tavan bitince başlar');
});

kontrol('zorunlu kişi ve sığmayan iş', () => {
  const girdi = {
    kisiler: [{ ad: 'A', haftaIci: 60, haftaSonu: 60 }, { ad: 'B', haftaIci: 200, haftaSonu: 200 }],
    gorevler: [G('X', 'uzun', 'orta', 150, 'A'), G('X', 'çok uzun', 'orta', 300), G('X', 'kısa', 'alt', 10, 'A')],
    baslangic: '2026-12-15', bitis: '2026-12-31',
  };
  const p = planla(girdi);
  denetle(girdi, p);
  assert.equal(p.sigmayan.length, 2);
  assert.match(p.sigmayan[0].neden, /^A /);
  assert.match(p.sigmayan[1].neden, /Kimse/);
  assert.equal(p.yetisir, false);
  assert.equal(p.atamalar[0].kisi, 'A');
});

kontrol('yetişmezse kaç gün geciktiğini söyler', () => {
  const girdi = {
    kisiler: [{ ad: 'A', haftaIci: 30, haftaSonu: 0 }],
    gorevler: Array.from({ length: 10 }, (_, i) => G('O' + i, 'i' + i, 'orta', 30)),
    baslangic: '2026-12-28', bitis: '2026-12-31', // Pzt–Per: 4 iş günü
  };
  const p = planla(girdi);
  denetle(girdi, p);
  // 10 iş günü gerekir: 28–31 Ara, 1 Oca Cuma, 4–8 Oca → son iş 8 Ocak Cuma
  assert.equal(p.sonTarih, '2027-01-08');
  assert.equal(p.gecikme, gunFarki('2026-12-31', '2027-01-08'));
  assert.equal(p.yetisir, false);
});

kontrol('örnek ev planı', () => {
  const girdi = { kisiler: ORNEK_KISILER, gorevler: ORNEK_GOREVLER, baslangic: '2026-12-15', bitis: '2026-12-31' };
  for (const k of ORNEK_KISILER) assert.equal(kisiHatasi(k), '');
  for (const g of ORNEK_GOREVLER) assert.equal(gorevHatasi(g, ORNEK_KISILER.map(k => k.ad)), '');
  const p = planla(girdi);
  denetle(girdi, p);
  assert.equal(p.toplam, 565);
  assert.equal(p.planli, 565);
  assert.equal(p.yetisir, true);
  assert.equal(p.atamalar.find(a => a.ad === 'Gardırobu ayıklamak').kisi, 'Ben');
  const paylar = p.kisiler.reduce((s, k) => s + k.pay, 0);
  assert.ok(Math.abs(paylar - 100) < 1e-9);
});

kontrol('300 rastgele evde bütün kurallar tutar', () => {
  const katlar = ['ust', 'orta', 'alt'];
  for (let n = 0; n < 300; n++) {
    const kisiler = Array.from({ length: 1 + Math.floor(rast() * 4) }, (_, i) => ({
      ad: 'K' + i, haftaIci: Math.floor(rast() * 5) * 30, haftaSonu: Math.floor(rast() * 7) * 30,
    }));
    const gorevler = Array.from({ length: 1 + Math.floor(rast() * 15) }, (_, i) => G(
      'Oda' + Math.floor(rast() * 4), 'g' + i, katlar[Math.floor(rast() * 3)], 5 + Math.floor(rast() * 40) * 5,
      rast() < 0.15 ? 'K' + Math.floor(rast() * kisiler.length) : '',
    ));
    const girdi = { kisiler, gorevler, baslangic: '2026-12-15', bitis: '2026-12-31' };
    const p = planla(girdi);
    denetle(girdi, p);
    // kimsenin süresi yetmiyorsa sığmayanlarda, yetiyorsa planda olmalı
    for (const g of gorevler) {
      const aday = kisiler.filter(k => !g.kim || g.kim === k.ad);
      const sigar = aday.some(k => Math.max(k.haftaIci, k.haftaSonu) >= g.dakika);
      assert.equal(p.sigmayan.some(s => s.ad === g.ad), !sigar, g.ad);
    }
  }
});

console.log(`${sayac} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
