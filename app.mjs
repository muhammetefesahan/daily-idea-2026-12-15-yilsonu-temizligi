import {
  KATLAR, sayiOku, sureYaz, tarihOku, isoYaz, gunFarki, tarihYaz, kisiHatasi, gorevHatasi, planla, ORNEK_KISILER, ORNEK_GOREVLER,
} from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'yilsonu-temizligi-v1';
const EN_COK_KISI = 8, EN_COK_IS = 60;
const RENK = ['#5fd7ff', '#ff8a3d', '#5fcf7a', '#ffcf3a', '#ff8f86', '#c9a7ff', '#7ee0c3', '#f2a6d0'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Bugünü yerel saatle al (UTC'ye çevirince gece yarısı kayabilir)
const simdi = new Date();
const BUGUN = isoYaz(new Date(Date.UTC(simdi.getFullYear(), simdi.getMonth(), simdi.getDate())));
const YIL_SONU = `${simdi.getFullYear()}-12-31`;

const ornek = () => ({
  baslangic: BUGUN, bitis: YIL_SONU,
  kisiler: ORNEK_KISILER.map(k => ({ ad: k.ad, haftaIci: String(k.haftaIci), haftaSonu: String(k.haftaSonu) })),
  isler: ORNEK_GOREVLER.map(g => ({ ...g, dakika: String(g.dakika) })),
  bitti: {},
});

let durum = yukle();
function yukle() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR));
    if (d && Array.isArray(d.kisiler) && Array.isArray(d.isler)) return { ...ornek(), ...d, bitti: d.bitti || {} };
  } catch { /* bozuk kayıt: örnekle başla */ }
  return ornek();
}
function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* gizli pencere vb. */ } }
const isAnahtar = g => g.oda.trim() + '|' + g.ad.trim();

// ---------- Tarihler ----------
$('baslangic').addEventListener('input', e => { durum.baslangic = e.target.value; hesapla(); });
$('bitis').addEventListener('input', e => { durum.bitis = e.target.value; hesapla(); });

// ---------- Kişiler ----------
function kisileriCiz() {
  $('kisiler').innerHTML = durum.kisiler.map((k, i) => `
    <div class="kisi" data-i="${i}">
      <label class="ad-k"><span class="etiket-m">Ad</span><i class="nokta" style="background:${RENK[i % RENK.length]}"></i><input data-k="ad" value="${esc(k.ad)}" placeholder="${i + 1}. kişi" aria-label="Kişinin adı" autocomplete="off"></label>
      <label><span class="etiket-m">Hafta içi (dk/gün)</span><input data-k="haftaIci" value="${esc(k.haftaIci)}" inputmode="numeric" aria-label="Hafta içi günde kaç dakika" autocomplete="off"></label>
      <label><span class="etiket-m">Hafta sonu (dk/gün)</span><input data-k="haftaSonu" value="${esc(k.haftaSonu)}" inputmode="numeric" aria-label="Hafta sonu günde kaç dakika" autocomplete="off"></label>
      <button class="sil" data-sil="${i}" aria-label="${esc(k.ad || (i + 1) + '. kişi')} kişisini sil" title="Sil">✕</button>
      <p class="uyari" hidden></p>
    </div>`).join('') || '<p class="bos">Henüz kimse yok.</p>';
  $('kisiEkle').disabled = durum.kisiler.length >= EN_COK_KISI;
}
$('kisiler').addEventListener('input', e => {
  const s = e.target.closest('.kisi'), k = e.target.dataset.k; if (!s || !k) return;
  const kisi = durum.kisiler[+s.dataset.i], eski = kisi.ad.trim();
  kisi[k] = e.target.value;
  if (k === 'ad') {
    // adı değişen kişiye verilmiş işler onunla gelsin
    if (eski && kisi.ad.trim()) durum.isler.forEach(g => { if (g.kim === eski) g.kim = kisi.ad.trim(); });
    kimSecenekleri();
  }
  hesapla();
});
$('kisiler').addEventListener('click', e => {
  const i = e.target.dataset.sil; if (i === undefined) return;
  const ad = durum.kisiler[+i].ad.trim();
  durum.kisiler.splice(+i, 1);
  // silinen kişiye zorunlu verilmiş işler "herkes"e döner
  durum.isler.forEach(g => { if (g.kim && g.kim === ad) g.kim = ''; });
  kisileriCiz(); isleriCiz(); hesapla();
});
$('kisiEkle').addEventListener('click', () => {
  if (durum.kisiler.length >= EN_COK_KISI) return;
  durum.kisiler.push({ ad: '', haftaIci: '60', haftaSonu: '120' });
  kisileriCiz(); kimSecenekleri(); hesapla();
  $('kisiler').querySelector('.kisi:last-child input').focus();
});

// ---------- İşler ----------
const kisiAdlari = () => durum.kisiler.map(k => k.ad.trim()).filter(Boolean);
const kimHtml = sec => {
  const adlar = [...new Set(kisiAdlari())];
  if (sec && !adlar.includes(sec)) adlar.push(sec); // yazım sırasında kaybolmasın; hata olarak gösterilir
  return `<option value="">Herkes</option>` + adlar.map(a => `<option value="${esc(a)}"${a === sec ? ' selected' : ''}>${esc(a)}</option>`).join('');
};
function isleriCiz() {
  $('isler').innerHTML = durum.isler.map((g, i) => `
    <div class="is" data-i="${i}">
      <label class="oda-k"><span class="etiket-m">Oda</span><input data-k="oda" value="${esc(g.oda)}" placeholder="Oda" aria-label="Oda" autocomplete="off"></label>
      <label class="is-ad"><span class="etiket-m">İş</span><input data-k="ad" value="${esc(g.ad)}" placeholder="${i + 1}. iş" aria-label="İş" autocomplete="off"></label>
      <label class="kat-k"><span class="etiket-m">Yükseklik</span><select data-k="kat" aria-label="Yükseklik">${Object.entries(KATLAR).map(([k, v]) => `<option value="${k}"${k === g.kat ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="dk-k"><span class="etiket-m">Dakika</span><input data-k="dakika" value="${esc(g.dakika)}" inputmode="numeric" aria-label="Kaç dakika sürer" autocomplete="off"></label>
      <label class="kim-k"><span class="etiket-m">Kim</span><select data-k="kim" aria-label="Kim yapacak">${kimHtml(g.kim)}</select></label>
      <button class="sil" data-sil="${i}" aria-label="${esc(g.ad || (i + 1) + '. iş')} işini sil" title="Sil">✕</button>
      <p class="uyari" hidden></p>
    </div>`).join('') || '<p class="bos">Henüz iş yok. "+ İş ekle" ya da "Örnekle başla".</p>';
  $('isEkle').disabled = durum.isler.length >= EN_COK_IS;
}
function kimSecenekleri() {
  $('isler').querySelectorAll('.is').forEach(s => { s.querySelector('[data-k="kim"]').innerHTML = kimHtml(durum.isler[+s.dataset.i].kim); });
}
$('isler').addEventListener('input', e => {
  const s = e.target.closest('.is'), k = e.target.dataset.k; if (!s || !k) return;
  durum.isler[+s.dataset.i][k] = e.target.value;
  hesapla();
});
$('isler').addEventListener('click', e => {
  const i = e.target.dataset.sil; if (i === undefined) return;
  durum.isler.splice(+i, 1); isleriCiz(); hesapla();
});
$('isEkle').addEventListener('click', () => {
  if (durum.isler.length >= EN_COK_IS) return;
  const son = durum.isler[durum.isler.length - 1];
  durum.isler.push({ oda: son ? son.oda : '', ad: '', kat: 'orta', dakika: '20', kim: '' });
  isleriCiz(); hesapla();
  $('isler').querySelector('.is:last-child [data-k="ad"]').focus();
});
$('ornek').addEventListener('click', () => {
  if (durum.isler.length && !confirm('Kişiler ve işler örnekle değişsin mi? Yazdıklarım silinir.')) return;
  const o = ornek(); durum = { ...o, baslangic: durum.baslangic, bitis: durum.bitis }; ciz();
});
$('temizle').addEventListener('click', () => {
  if (!confirm('Bütün işler ve işaretler silinsin mi?')) return;
  durum.isler = []; durum.bitti = {}; isleriCiz(); hesapla();
});

// ---------- Plan işaretleri ----------
$('plan').addEventListener('change', e => {
  const a = e.target.dataset.bitti; if (a === undefined) return;
  if (e.target.checked) durum.bitti[a] = true; else delete durum.bitti[a];
  hesapla();
});
$('isaretSil').addEventListener('click', () => { durum.bitti = {}; hesapla(); });

// ---------- Hesap ----------
let sonPlan = null;
function hesapla() {
  kaydet();
  // kişiler
  const kisiler = [], kisiRenk = new Map();
  const adSayisi = new Map();
  durum.kisiler.forEach(k => { const a = k.ad.trim(); if (a) adSayisi.set(a, (adSayisi.get(a) || 0) + 1); });
  $('kisiler').querySelectorAll('.kisi').forEach(s => {
    const i = +s.dataset.i, h = durum.kisiler[i];
    const k = { ad: h.ad.trim(), haftaIci: sayiOku(h.haftaIci), haftaSonu: sayiOku(h.haftaSonu) };
    let hata = kisiHatasi(k);
    if (!hata && adSayisi.get(k.ad) > 1) hata = `"${k.ad}" adı iki kez yazılmış; adlar farklı olmalı.`;
    s.querySelector('[data-k="ad"]').classList.toggle('hatali', !k.ad || adSayisi.get(k.ad) > 1);
    for (const a of ['haftaIci', 'haftaSonu']) s.querySelector(`[data-k="${a}"]`).classList.toggle('hatali', !(k[a] >= 0 && k[a] <= 960));
    const p = s.querySelector('.uyari'); p.hidden = !hata; p.textContent = hata;
    if (!hata) { kisiRenk.set(k.ad, RENK[i % RENK.length]); kisiler.push(k); }
  });
  $('kisiToplam').innerHTML = kisiler.length ? `Hafta içi günde <b>${sureYaz(kisiler.reduce((t, k) => t + k.haftaIci, 0))}</b>` : '';

  // işler
  const adlar = kisiler.map(k => k.ad), gorevler = [];
  $('isler').querySelectorAll('.is').forEach(s => {
    const i = +s.dataset.i, h = durum.isler[i];
    const g = { oda: h.oda.trim() || 'Oda belirsiz', ad: h.ad.trim() || `${i + 1}. iş`, kat: h.kat, dakika: sayiOku(h.dakika), kim: h.kim };
    const hata = gorevHatasi(g, adlar);
    s.querySelector('[data-k="dakika"]').classList.toggle('hatali', !(g.dakika > 0 && g.dakika <= 960));
    s.querySelector('[data-k="kim"]').classList.toggle('hatali', !!g.kim && !adlar.includes(g.kim));
    const p = s.querySelector('.uyari'); p.hidden = !hata; p.textContent = hata;
    if (!hata) gorevler.push({ ...g, anahtar: isAnahtar(h) });
  });
  $('isToplam').innerHTML = gorevler.length ? `${gorevler.length} iş · <b>${sureYaz(gorevler.reduce((t, g) => t + g.dakika, 0))}</b>` : '';

  // tarihler
  const b = tarihOku(durum.baslangic), s = tarihOku(durum.bitis);
  let tarihHata = '';
  if (!b || !s) tarihHata = 'İki tarihi de seçmeliyim.';
  else if (s < b) tarihHata = 'Bitiş tarihi başlangıçtan önce olamaz.';
  $('tarihHata').hidden = !tarihHata; $('tarihHata').textContent = tarihHata;
  $('baslangic').classList.toggle('hatali', !b || (!!tarihHata && !!s));
  $('bitis').classList.toggle('hatali', !s || (!!tarihHata && !!b));

  if (tarihHata || !kisiler.length || !gorevler.length) {
    sonPlan = null;
    const neden = tarihHata ? 'Önce tarihleri düzeltmeliyim.' : !kisiler.length ? 'Plan için en az bir kişi gerekiyor.' : 'Plan için en az bir iş gerekiyor.';
    $('ozet').innerHTML = `<div class="etiket">Plan</div><div class="dev">—</div><p class="cumle">${neden}</p>`;
    $('paylar').innerHTML = ''; $('payNot').textContent = ''; $('plan').innerHTML = '<p class="bos">Plan burada görünecek.</p>';
    $('isaretSil').hidden = true;
    return;
  }

  const p = planla({ kisiler, gorevler, baslangic: durum.baslangic, bitis: durum.bitis });
  sonPlan = p;
  ozetCiz(p);
  payCiz(p, kisiRenk);
  planCiz(p, kisiRenk);
}

function ozetCiz(p) {
  const bitenDk = p.atamalar.filter(a => durum.bitti[a.anahtar]).reduce((t, a) => t + a.dakika, 0);
  const oran = p.planli > 0 ? (bitenDk / p.planli) * 100 : 0;
  const gunSayisi = p.gunler.length;
  let dev, cumle, gec = false;
  if (!p.atamalar.length) {
    dev = 'Hiçbir iş sığmıyor'; gec = true;
    cumle = 'Her iş bir günde bitecek gibi planlanıyor; kimsenin bir günde ayırabildiği süre yetmiyor.';
  } else if (p.gecikme > 0) {
    gec = true;
    dev = `${p.gecikme} gün gecikiyor`;
    cumle = `Son iş <b>${tarihYaz(p.sonTarih)}</b> bitiyor; hedef <b>${tarihYaz(durum.bitis)}</b>. Birine daha fazla vakit yazmalı ya da bazı işleri bırakmalıyım.`;
  } else {
    dev = `${tarihYaz(p.sonTarih)} bitiyor`;
    const pay = gunFarki(p.sonTarih, durum.bitis);
    cumle = pay > 0 ? `Hedeften <b>${pay} gün</b> önce bitiyor. Arada ${pay === 1 ? 'bir' : pay} günlük pay var.` : 'Tam son gün bitiyor; hiç pay yok.';
  }
  if (p.sigmayan.length) { gec = true; cumle += ` <b>${p.sigmayan.length} iş</b> hiçbir güne sığmıyor (aşağıda).`; }
  $('ozet').innerHTML = `
    <div class="etiket">${tarihYaz(durum.baslangic, false)} → ${tarihYaz(durum.bitis, false)}</div>
    <div class="dev${gec ? ' gec' : ''}">${dev}</div>
    <p class="cumle">${cumle}</p>
    <div class="kutular">
      <div><b>${sureYaz(p.planli)}</b><span>Toplam iş (${p.atamalar.length} iş)</span></div>
      <div><b>${gunSayisi} gün</b><span>Temizlik yapılan gün</span></div>
      <div><b>${sureYaz(p.zamanTop)}</b><span>Hedefe kadar evdekilerin vakti</span></div>
      <div><b>%${Math.round(oran)}</b><span>Bitirdiğim (${sureYaz(bitenDk)})</span></div>
    </div>
    <div class="ilerleme" role="progressbar" aria-label="Biten işler" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(oran)}"><i style="width:${oran}%"></i></div>`;
}

function payCiz(p, renk) {
  const en = Math.max(...p.kisiler.map(k => Math.max(k.pay, k.adilPay)), 1);
  $('paylar').innerHTML = p.kisiler.map(k => `
    <div class="pay"><span class="ad">${esc(k.ad)}<small>${k.is} iş · ${sureYaz(k.dakika)}</small></span>
      <span class="cubuk" title="Çizgi: vaktine göre düşen pay"><i style="width:${(k.pay / en) * 100}%;background:${renk.get(k.ad)}"></i><em style="left:calc(${(k.adilPay / en) * 100}% - 1px)"></em></span>
      <b>%${Math.round(k.pay)}</b></div>`).join('');
  $('payNot').innerHTML = 'Renkli çubuk işlerin ne kadarını yaptığını, açık çizgi ise <b>vaktine göre</b> ne kadarının düşeceğini gösteriyor. Çok vakti olan çok iş alıyor; ama işler bölünmediği ve toz sırası beklettiği için tam eşit olmuyor.';
}

function planCiz(p, renk) {
  const gunlerHtml = p.gunler.map(g => {
    const gecmis = gunFarki(durum.bitis, g.tarih) > 0;
    return `<div class="gun"><h3${gecmis ? ' class="gecmis"' : ''}>${tarihYaz(g.tarih)}<span>${sureYaz(g.dakika)}${gecmis ? ' · hedeften sonra' : ''}</span></h3>
      ${g.isler.map(a => `<label class="plan-is${durum.bitti[a.anahtar] ? ' bitti' : ''}">
        <input type="checkbox" data-bitti="${esc(a.anahtar)}"${durum.bitti[a.anahtar] ? ' checked' : ''}>
        <span class="yazi">${esc(a.ad)} <small>· ${esc(a.oda)} · ${sureYaz(a.dakika)}</small></span>
        <span class="rozet" style="background:${renk.get(a.kisi)}">${esc(a.kisi)}</span></label>`).join('')}</div>`;
  }).join('');
  const sig = p.sigmayan.length ? `<div class="sigmayan"><b>Sığmayan işler</b>${p.sigmayan.map(g => `<div>${esc(g.ad)} <small>· ${esc(g.oda)} · ${sureYaz(g.dakika)}</small> — ${esc(g.neden)}</div>`).join('')}<div class="not">Bu işi ikiye bölebilir ya da birinin o günkü süresini artırabilirim.</div></div>` : '';
  $('plan').innerHTML = gunlerHtml + sig;
  $('isaretSil').hidden = !Object.keys(durum.bitti).length;
}

function ciz() {
  $('baslangic').value = durum.baslangic; $('bitis').value = durum.bitis;
  kisileriCiz(); isleriCiz(); hesapla();
}
ciz();
