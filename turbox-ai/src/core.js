// ---------- Temel: yardımcılar, ayarlar, veritabanı, bildirim, pencere ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const sinir = (v, a, b) => Math.min(b, Math.max(a, v));
const sec = (dizi) => dizi[Math.floor(Math.random() * dizi.length)];
const karistir = (dizi) => { const d = [...dizi]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
const ic = (ad, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IKON[ad] || ''}</svg>`;
// Uygulama önizleme pencerelerinde (kum havuzlu çerçeve) form göndermek yasaktır: düğmeler sessizce ölürdü.
// Gerçek gönderim hiç kullanılmaz, submit olayı elle ateşlenir. Formdaki Enter da aynı tıklamayı üretir
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('button,input[type=submit]'); if (!b || b.type !== 'submit' || !b.form || b.disabled || e.defaultPrevented) return;
  e.preventDefault(); if (b.form.reportValidity()) b.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
});
// İçerik güvenliği kuralı interneti kapatmışsa bunu bağlantı hatasından ayır
const Kisit = { ag: false };
document.addEventListener('securitypolicyviolation', (e) => { if (/connect-src|default-src/.test(e.effectiveDirective || e.violatedDirective) && !Kisit.ag) { Kisit.ag = true; Olay.emit('motor'); } });
const KISIT_YAZI = 'Bu önizleme penceresi internete çıkamıyor, yapay zeka burada çalışmaz.';
const YEREL = location.protocol === 'file:' || location.origin === 'null' || location.protocol === 'content:';
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

// Metni Türkçe kurallarla sadeleştirir: arama ve benzerlik için
const sade = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

const LS = {
  get(k, d) { try { const v = localStorage.getItem('zeka.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('zeka.' + k, JSON.stringify(v)); } catch { /* depolama kapalı olabilir */ } },
  del(k) { try { localStorage.removeItem('zeka.' + k); } catch { /* yok say */ } },
};

const VARSAYILAN = {
  tema: 'abanoz', vurgu: '', yazi: 1, hareket: true, efekt: 0.5, titresim: true,
  motor: 'oto', model: {}, anahtar: {}, ozelTaban: '', hazirAcik: true, hordeAcik: false, yedekAg: true, kesintisiz: true,
  duzey: 'dengeli', sicaklik: 0.8, uzunluk: 'oto', kisilik: 'zeka', ozelTalimat: '', isim: '', dil: 'oto',
  kalkan: true, araclar: true, hafizaAcik: true, oneriler: true,
  sesKaynak: 'oto', sesAd: '', sesHiz: 1, sesTon: 1, dinlemeDil: 'tr-TR', otoOku: false, surekli: true, altyazi: true,
  gorselMotor: 'oto', gorselKalite: 'dengeli', videoMotor: 'oto', kurulum: false,
};
const A = { ...VARSAYILAN, ...LS.get('ayar', {}) };
const ayarKaydet = (yama) => { Object.assign(A, yama || {}); LS.set('ayar', A); };

// ---------- Olaylar ----------
const Olay = {
  h: {},
  on(a, f) { (this.h[a] ||= []).push(f); },
  emit(a, v) { (this.h[a] || []).forEach((f) => { try { f(v); } catch (e) { console.error(e); } }); },
};

// ---------- IndexedDB (yoksa bellekte tutar) ----------
const DB = {
  db: null, bellek: { sohbet: new Map(), medya: new Map(), kv: new Map() }, kalici: false,
  ac() {
    return new Promise((ok) => {
      let r;
      const bitir = (db) => { this.db = db; this.kalici = !!db; ok(!!db); };
      try { r = indexedDB.open('turbox-zeka', 1); } catch { return bitir(null); }
      r.onupgradeneeded = () => { for (const s of ['sohbet', 'medya', 'kv']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
      r.onsuccess = () => bitir(r.result);
      r.onerror = () => bitir(null);
      setTimeout(() => { if (!this.db) ok(false); }, 4000);
    });
  },
  _t(s, mod, f) {
    return new Promise((ok, no) => {
      try { const t = this.db.transaction(s, mod); const q = f(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); } catch (e) { no(e); }
    });
  },
  async koy(s, v) {
    if (!this.db) { this.bellek[s].set(v.id, v); return v; }
    try { await this._t(s, 'readwrite', (o) => o.put(v)); } catch (e) {
      this.bellek[s].set(v.id, v);
      if (e && e.name === 'QuotaExceededError') bildir('Tarayıcı depolaması doldu. Galeriden eski dosyaları sil.', 'hata');
    }
    return v;
  },
  async al(s, id) { if (this.bellek[s].has(id)) return this.bellek[s].get(id); return this.db ? this._t(s, 'readonly', (o) => o.get(id)).catch(() => undefined) : undefined; },
  async hepsi(s) { const d = this.db ? await this._t(s, 'readonly', (o) => o.getAll()).catch(() => []) : []; const b = [...this.bellek[s].values()]; return [...d.filter((x) => !this.bellek[s].has(x.id)), ...b]; },
  async sil(s, id) { this.bellek[s].delete(id); if (this.db) await this._t(s, 'readwrite', (o) => o.delete(id)).catch(() => {}); },
  async bosalt(s) { this.bellek[s].clear(); if (this.db) await this._t(s, 'readwrite', (o) => o.clear()).catch(() => {}); },
};

// ---------- Medya (görsel, video, ses) deposu ----------
const Medya = {
  url: new Map(),
  async ekle(blob, bilgi) {
    const k = { id: uid(), blob, ts: Date.now(), ...bilgi };
    await DB.koy('medya', k);
    Olay.emit('medya', k);
    return k;
  },
  async adres(id) {
    if (this.url.has(id)) return this.url.get(id);
    const k = await DB.al('medya', id);
    if (!k) return '';
    const u = k.blob ? URL.createObjectURL(k.blob) : (k.uzak || '');
    this.url.set(id, u);
    return u;
  },
  async sil(id) { const u = this.url.get(id); if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); this.url.delete(id); await DB.sil('medya', id); Olay.emit('medya', null); },
};

const dataBlob = (d) => { const [b, v] = [d.slice(0, d.indexOf(',')), d.slice(d.indexOf(',') + 1)]; const m = (b.match(/data:([^;,]+)/) || [])[1] || 'application/octet-stream'; if (!/;base64/.test(b)) return new Blob([decodeURIComponent(v)], { type: m }); const s = atob(v); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: m }); };
const blobData = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });

// Büyük fotoğrafı küçültür: yapay zekaya hızlı gitsin
async function gorselKucult(blob, enb = 1280, kalite = 0.86) {
  const u = URL.createObjectURL(blob);
  try {
    const im = await gorselYukle(u);
    const o = Math.min(1, enb / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * o)); c.height = Math.max(1, Math.round(im.naturalHeight * o));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b || blob), 'image/jpeg', kalite));
  } finally { URL.revokeObjectURL(u); }
}
function gorselYukle(src, capraz) { return new Promise((ok, no) => { const im = new Image(); if (capraz) im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => no(new Error('Görsel yüklenemedi')); im.src = src; }); }

function indir(icerik, ad, tur = 'text/plain;charset=utf-8') {
  const b = icerik instanceof Blob ? icerik : new Blob([icerik], { type: tur }); if (SAYFADA) return ClaudeKopru.indir(b, ad);
  const u = URL.createObjectURL(b);
  const a = document.createElement('a'); a.href = u; a.download = ad; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
  bildir(`${ad} indiriliyor`, 'tamam');
}
async function kopyala(t) {
  try { await navigator.clipboard.writeText(t); } catch {
    const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select();
    try { document.execCommand('copy'); } catch { bildir('Kopyalanamadı', 'hata'); x.remove(); return; } x.remove();
  }
  bildir('Kopyalandı', 'tamam');
}

// ---------- Bildirim ----------
function bildir(metin, tur = '', sure = 3400, eylem) {
  const k = $('#bildirimler'); if (!k) return;
  const n = el(`<div class="bildirim ${tur}" role="status">${ic(tur === 'hata' ? 'circle-alert' : tur === 'tamam' ? 'check' : 'info')}<span></span></div>`);
  $('span', n).textContent = metin;
  if (eylem) { const b = el('<button class="bag"></button>'); b.textContent = eylem.ad; b.onclick = () => { eylem.f(); n.remove(); }; n.append(b); }
  k.append(n); while (k.children.length > 4) k.firstElementChild.remove();
  setTimeout(() => { n.classList.add('git'); setTimeout(() => n.remove(), 260); }, sure);
  if (tur === 'hata') Ses.cal('hata');
}

// ---------- Pencere ----------
const Pencere = {
  yigin: [],
  ac(baslik, icerik, { sinif = '', kapaninca } = {}) {
    const p = el(`<div class="perde ${sinif}"><section class="pencere" role="dialog" aria-modal="true"><header><h2></h2><button class="dg" data-kapat aria-label="Kapat">${ic('x')}</button></header><div class="ic-alan"></div></section></div>`);
    $('h2', p).textContent = baslik;
    $('.pencere', p).setAttribute('aria-label', baslik);
    const alan = $('.ic-alan', p);
    if (typeof icerik === 'string') alan.innerHTML = icerik; else if (icerik) alan.append(icerik);
    const onceki = document.activeElement;
    const kapat = () => { if (p.dataset.k) return; p.dataset.k = 1; p.classList.add('git'); this.yigin = this.yigin.filter((x) => x.p !== p); setTimeout(() => p.remove(), 200); if (kapaninca) kapaninca(); if (onceki && onceki.focus) try { onceki.focus({ preventScroll: true }); } catch { /* yok say */ } };
    p.addEventListener('pointerdown', (e) => { if (e.target === p) kapat(); });
    $('[data-kapat]', p).onclick = kapat;
    document.body.append(p); this.yigin.push({ p, kapat }); Ses.cal('ac');
    // Kullanıcı bu arada başka bir kutuya geçtiyse ya da pencere kapandıysa odağı çalma
    setTimeout(() => { const h = $('[autofocus]', p); if (h && !p.dataset.k && !(p.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) h.focus(); }, 60);
    return { kok: p, alan, kapat };
  },
  ustKapat() { const u = this.yigin.at(-1); if (u) { u.kapat(); return true; } return false; },
  onay(baslik, metin, evet = 'Evet', tehlike) {
    return new Promise((ok) => {
      let c = false;
      const w = this.ac(baslik, `<p class="soluk"></p><div class="satir sag"><button class="bt" data-h>Vazgeç</button><button class="bt ${tehlike ? 'tehlike' : 'ana'}" data-e></button></div>`, { sinif: 'dar', kapaninca: () => ok(c) });
      $('p', w.alan).textContent = metin; $('[data-e]', w.alan).textContent = evet;
      $('[data-h]', w.alan).onclick = w.kapat; $('[data-e]', w.alan).onclick = () => { c = true; w.kapat(); };
    });
  },
  sor(baslik, ilk = '', ipucu = '') {
    return new Promise((ok) => {
      let c = null;
      const w = this.ac(baslik, `<form><input class="gr" id="pencere-girdi" autofocus placeholder="${esc(ipucu)}"><div class="satir sag"><button class="bt ana">Tamam</button></div></form>`, { sinif: 'dar', kapaninca: () => ok(c) });
      const i = $('input', w.alan); i.value = ilk;
      $('form', w.alan).onsubmit = (e) => { e.preventDefault(); c = i.value.trim(); w.kapat(); };
    });
  },
};

const tarihYaz = (ts) => new Date(ts).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const titret = (ms = 8) => { if (A.titresim && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* yok say */ } };

// JSON'u serbest metnin içinden çıkarır
function jsonBul(t) {
  const s = String(t || '').replace(/```(?:json)?/gi, '');
  for (const [a, b] of [['{', '}'], ['[', ']']]) {
    const i = s.indexOf(a), j = s.lastIndexOf(b);
    if (i < 0 || j <= i) continue;
    const ham = s.slice(i, j + 1);
    for (const d of [ham, ham.replace(/,\s*([}\]])/g, '$1').replace(/[\u201c\u201d]/g, '"')]) try { return JSON.parse(d); } catch { /* sıradaki deneme */ }
  }
  return null;
}
async function zamanAsimi(soz, ms, ad = 'İstek') { let z; try { return await Promise.race([soz, new Promise((_, no) => { z = setTimeout(() => no(new Error(ad + ' zaman aşımına uğradı')), ms); })]); } finally { clearTimeout(z); } }
