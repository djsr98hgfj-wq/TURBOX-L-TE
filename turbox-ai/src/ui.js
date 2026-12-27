// ---------- Arayüz: gezinme, menü, giriş ekranı, yazı alanı ----------

// Küçük açılır menü. l: [{ad, ik, f, alt, sec, tehlike, baslik}]
const Menu = {
  k: null,
  ac(yer, l) {
    this.kapat(); const k = this.k = el('<div class="acilir" role="menu"></div>');
    for (const x of l.filter(Boolean)) {
      if (x.baslik) { const b = el('<p></p>'); b.textContent = x.baslik; k.append(b); continue; }
      const b = el(`<button role="${x.sec === undefined ? 'menuitem' : 'menuitemradio'}"${x.sec === undefined ? '' : ` aria-checked="${!!x.sec}"`} class="${x.tehlike ? 'tehlike' : ''}">${ic(x.ik || 'circle-help')}<span><b></b>${x.alt ? '<small></small>' : ''}</span>${x.sec ? ic('check', 'secik') : ''}</button>`);
      $('b', b).textContent = x.ad; if (x.alt) $('small', b).textContent = x.alt; b.onclick = () => { this.kapat(); Ses.cal('tik'); x.f(); }; k.append(b);
    }
    document.body.append(k); const r = yer.getBoundingClientRect(), g = k.offsetWidth, y = k.offsetHeight, H = innerHeight;
    k.style.left = sinir(r.left + g > innerWidth - 8 ? r.right - g : r.left, 8, Math.max(8, innerWidth - g - 8)) + 'px';
    const alt = H - r.bottom - 12, ust = r.top - 12; if (y <= alt || alt >= ust) { k.style.top = r.bottom + 6 + 'px'; k.style.maxHeight = alt + 'px'; } else { k.style.bottom = H - r.top + 6 + 'px'; k.style.maxHeight = ust + 'px'; }
    this.yer = yer; yer.setAttribute('aria-expanded', 'true'); $('button', k)?.focus({ preventScroll: true }); Ses.cal('ac');
    k.onkeydown = (e) => { const b = $$('button', k), i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length].focus(); } };
  },
  kapat() { if (!this.k) return false; const ic1 = this.k.contains(document.activeElement); this.k.remove(); this.k = null; this.yer?.setAttribute('aria-expanded', 'false'); if (ic1) this.yer?.focus({ preventScroll: true }); return true; },
};
document.addEventListener('pointerdown', (e) => { if (Menu.k && !Menu.k.contains(e.target) && !Menu.yer?.contains(e.target)) Menu.kapat(); }, true);

const DUZEY = { hizli: ['Hızlı', 'zap', 'Anında kısa yanıt'], dengeli: ['Dengeli', 'gauge', 'Günlük işler için en iyisi'], dahi: ['Dahi', 'brain', 'En güçlü model, uzun düşünür'] };
const MOD = { dusun: ['Düşün', 'brain', 'Zor soruda adım adım derin düşünür'], arastir: ['Araştır', 'globe', 'Onlarca kaynağı okuyup kaynaklı rapor yazar'], konsey: ['Konsey', 'users', 'Üç uzman tartışır, başkan en iyi yanıtı verir'] };

// Giriş ekranındaki öneriler: [metin, ikon, mod]
const ONERI = [
  ['Bugün dünyada neler oldu, 5 maddede anlat', 'newspaper'], ['İstanbul için bu haftanın havası nasıl?', 'cloud-sun'], ['Dolar ve euro şu an kaç lira?', 'coins'], ['Bana telefonda oynanan bir uzay oyunu yaz', 'code-xml'],
  ['Kara deliğin içine düşsem ne görürdüm?', 'brain', 'dusun'], ['Elektrikli araba mı, hibrit mi? Araştır ve karşılaştır', 'globe', 'arastir'], ['Yapay zeka işleri nasıl değiştirecek?', 'users', 'konsey'], ['Gece yarısı kütüphanede geçen bir gizem hikâyesi yaz', 'book-open'],
  ['Uzayda çay içen bir kedi çiz', 'image'], ['Sakin bir piyano parçası bestele', 'music'], ['20 dakika sonra çayı hatırlat', 'timer'], ['Bana hiç duymadığım bir tarih olayı anlat', 'history'],
  ['Evdeki yumurta, domates ve peynirle ne yapabilirim?', 'sparkles'], ['Kesirleri pizza ile anlat', 'graduation-cap'], ['Türkiye nüfusunun yıllara göre grafiğini çiz', 'chart-column'], ['Beni genel kültürden 5 soruyla sına', 'list-checks'],
  ['Bir YouTube oyun kanalı için 10 video fikri ver', 'clapperboard'], ['Haftada 3 gün, evde spor planı hazırla', 'gauge'], ['Mars kolonisi kurmanın en zor yanı ne?', 'globe', 'arastir'], ['İngilizce günlük konuşma pratiği yapalım', 'languages'],
  ['Fotoğrafımdaki soruyu çöz', 'camera'], ['Rüyalar neden bu kadar tuhaf?', 'brain'], ['Kendi oyunumu yapmaya nereden başlamalıyım?', 'code-xml'], ['1000 lirayı üç arkadaşa 2, 3 ve 5 oranında bölüştür', 'calculator'],
  ['Satrançta ilk 10 hamleyi iyi oynamanın yolu', 'layers'], ['Bir robot ile papatya arasında geçen şiir yaz', 'pencil'], ['Bu hafta gökyüzünde ne görülebilir?', 'sparkles', 'arastir'], ['Kanıtla: asal sayılar sonsuzdur', 'brain', 'dusun'],
  ['Telefonumun pili neden çabuk bitiyor?', 'smartphone'], ['Kapadokya için 2 günlük gezi planı yap', 'globe'], ['Bana zor bir mantık bilmecesi sor', 'circle-help'], ['Blok dünyada bir şato çiz, gün batımı olsun', 'image'],
  ['Pomodoro sayacı olan bir site yap', 'timer'], ['Kahve mi çay mı? Bilim ne diyor?', 'globe', 'arastir'], ['Sınav kaygımı azaltacak bir plan yap', 'notebook-pen'], ['Dinozorlar yok olmasaydı ne olurdu?', 'users', 'konsey'],
  ['Bitcoin son durumda ne kadar?', 'coins'], ['Adımdan bir logo tasarla', 'wand-sparkles'], ['Bir fıkra anlat ama bayat olmasın', 'sparkles'], ['Okuldaki proje için ilginç bir deney öner', 'zap'],
];

const Arayuz = {
  g: 'sohbet',
  // ---------- Gezinme ----------
  sayfalar: { gorsel: ['Görsel stüdyosu', 'image'], video: ['Video stüdyosu', 'clapperboard'], atolye: ['Uygulama atölyesi', 'code-xml'], muzik: ['Müzik ve ses', 'music'], araclar: ['Araçlar', 'wrench'], galeri: ['Galeri', 'folder'], notlar: ['Notlar', 'notebook-pen'] },
  git(v, on, geri) {
    if (v !== 'sohbet' && !this.sayfalar[v]) v = 'sohbet';
    if (this.g === 'video') Film.dur(); if (this.g === 'muzik') Muzik.dur();
    const ayni = this.g === v; this.g = v; document.body.dataset.sayfa = v; const yer = $('#sayfa-yeri'); yer.innerHTML = '';
    $('#sohbet').hidden = v !== 'sohbet'; yer.hidden = v === 'sohbet';
    if (v !== 'sohbet') { const k = el('<section id="sayfa" tabindex="-1"></section>'); yer.append(k); ({ gorsel: Gorsel, video: Video, atolye: Atolye, muzik: Muzik, galeri: Galeri, araclar: Araclar, notlar: NotSayfa })[v].sayfa(k, on); k.focus({ preventScroll: true }); }
    if (!geri && !ayni) try { history.pushState({ v }, '', '#' + v); } catch { /* gömülü sayfada geçmiş yok */ }
    this.yanKapat(); this.durum(); this.kureYerlestir(); this.yanSec();
  },
  geri(e) {
    const itilsin = () => { try { history.pushState({ v: this.g }, '', '#' + this.g); } catch { /* yok say */ } };
    if (Menu.kapat() || Pencere.ustKapat()) return itilsin(); if (SesliMod.k) { SesliMod.kapat(); return itilsin(); } const t = $('.tam'); if (t) { t.remove(); return itilsin(); }
    if (document.body.classList.contains('yan-acik')) { this.yanKapat(); return itilsin(); }
    this.git(e.state?.v || location.hash.slice(1) || 'sohbet', null, true);
  },
  kureYerlestir() { Kure.cv?.classList.remove('kucuk'); if (SesliMod.k) return; const ev = document.body.classList.contains('bos') && this.g === 'sohbet'; Kure.tak(ev ? $('#rozet-kure') : $('#ust-kure')); },

  // ---------- Yan menü ----------
  yanKur() {
    const y = $('#yan');
    y.innerHTML = `<div class="marka"><i class="yildiz"></i><b>TURBOX <em>Zekâ</em></b><button class="dg" id="yan-kapa" aria-label="Menüyü kapat">${ic('x')}</button></div>
<button class="bt ana genis" id="yeni">${ic('plus')}Yeni sohbet</button>
<nav aria-label="Bölümler">${['gorsel', 'video', 'atolye', 'muzik', 'araclar', 'galeri', 'notlar'].map((k) => `<button data-git="${k}">${ic(this.sayfalar[k][1])}<span>${{ gorsel: 'Görsel', video: 'Video', atolye: 'Atölye', muzik: 'Müzik', araclar: 'Araçlar', galeri: 'Galeri', notlar: 'Notlar' }[k]}</span></button>`).join('')}</nav>
<label class="ara-kutu">${ic('search')}<input id="ara" type="search" placeholder="Sohbetlerde ara" aria-label="Sohbetlerde ara"></label>
<div id="liste"></div>
<footer><button id="baglanti-dugme"></button><button class="dg" data-ayar aria-label="Ayarlar">${ic('settings')}</button></footer>`;
    $('#yeni').onclick = () => Sohbet.yeni(); $('#yan-kapa').onclick = () => this.yanKapat(); $('#ara').oninput = () => this.sohbetListesi(); $('#ortu').onclick = () => this.yanKapat();
    $('#baglanti-dugme').onclick = () => { this.yanKapat(); if (bagliMotorlar().length && !yalnizHazir()) Ayarlar.ac('baglanti'); else Kurulum.ac(); }; $('[data-ayar]', y).onclick = () => { this.yanKapat(); Ayarlar.ac(); };
    $('nav', y).onclick = (e) => { const b = e.target.closest('[data-git]'); if (b) { Ses.cal('tik'); this.git(b.dataset.git); } };
    $('#liste').onclick = (e) => { const s = e.target.closest('[data-s]'); if (!s) return; const id = s.dataset.s; if (e.target.closest('.cok')) this.sohbetMenu(e.target.closest('.cok'), Sohbet.l.find((x) => x.id === id)); else { Ses.cal('tik'); Sohbet.ac(id); this.yanKapat(); } };
  },
  yanAc() { document.body.classList.add('yan-acik'); Ses.cal('ac'); $('#yan-kapa').focus({ preventScroll: true }); },
  yanKapat() { document.body.classList.remove('yan-acik'); },
  yanSec() { $$('#yan [data-git]').forEach((b) => b.toggleAttribute('data-sec', b.dataset.git === this.g)); $$('#liste [data-s]').forEach((b) => b.toggleAttribute('data-sec', this.g === 'sohbet' && b.dataset.s === Sohbet.s?.id)); },
  sohbetListesi() {
    const k = $('#liste'); if (!k) return; const q = sade($('#ara').value); const g0 = new Date(); g0.setHours(0, 0, 0, 0); const g = g0.getTime(); const gr = {}; const l = Sohbet.l.filter((s) => s.mesajlar.length && (!q || sade(s.baslik).includes(q) || s.mesajlar.some((m) => sade(m.metin).includes(q))));
    for (const s of l) (gr[s.sabit ? 'Sabitlenen' : s.ts >= g ? 'Bugün' : s.ts >= g - 864e5 ? 'Dün' : s.ts >= g - 6 * 864e5 ? 'Bu hafta' : s.ts >= g - 30 * 864e5 ? 'Bu ay' : 'Daha eski'] ||= []).push(s);
    k.innerHTML = l.length ? ['Sabitlenen', 'Bugün', 'Dün', 'Bu hafta', 'Bu ay', 'Daha eski'].filter((x) => gr[x]).map((x) => `<h3>${x}</h3>${gr[x].slice(0, 200).map((s) => `<div class="s-satir" data-s="${s.id}"><button>${s.sabit ? ic('pin') : ''}<span>${esc(s.baslik || s.mesajlar[0]?.metin?.slice(0, 48) || 'Yeni sohbet')}</span></button><button class="dg cok" aria-label="Sohbet seçenekleri" aria-haspopup="menu">${ic('ellipsis')}</button></div>`).join('')}`).join('') : `<p class="soluk">${q ? 'Eşleşen sohbet yok.' : 'Sohbetlerin burada, yalnızca bu cihazda saklanır.'}</p>`; this.yanSec();
  },
  sohbetMenu(yer, s) {
    if (!s) return; const say = s.mesajlar.length;
    Menu.ac(yer, [
      say && { ad: s.sabit ? 'Sabitlemeyi kaldır' : 'Sabitle', ik: 'pin', f: async () => { s.sabit = !s.sabit; await Sohbet.kaydet(s, s.ts); } },
      say && { ad: 'Yeniden adlandır', ik: 'pencil', f: async () => { const a = await Pencere.sor('Sohbetin adı', s.baslik); if (a) { s.baslik = a.slice(0, 80); await Sohbet.kaydet(s, s.ts); this.durum(); } } },
      say && { ad: 'Dosya olarak indir', ik: 'download', alt: 'Markdown', f: () => indir(Sohbet.mdMetni(s), `${sade(s.baslik).replace(/\s+/g, '-').slice(0, 40) || 'sohbet'}.md`) },
      say && { ad: 'Web sayfası olarak indir', ik: 'globe', alt: 'Tek HTML dosyası', f: () => indir(this.sohbetHtml(s), `${sade(s.baslik).replace(/\s+/g, '-').slice(0, 40) || 'sohbet'}.html`, 'text/html;charset=utf-8') },
      say && { ad: 'Tümünü sesli oku', ik: 'volume-2', f: () => Konus.soyle(s.mesajlar.filter((m) => m.rol === 'zeka').map((m) => m.metin).join('\n')) },
      say && { ad: 'Sil', ik: 'trash-2', tehlike: true, f: () => Sohbet.sil(s.id) },
      !say && { ad: 'Yapay zekanın kişiliği', ik: 'user', f: () => Ayarlar.ac('zeka') },
    ]);
  },
  sohbetHtml(s) { return `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s.baslik)}</title><style>body{font:17px/1.6 system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px;color:#171413;background:#f3f5f4}h1{line-height:1.2}.b{background:#dfe9e6;border-radius:14px;padding:10px 16px;margin:28px 0 12px}pre{background:#171413;color:#f4efe8;padding:14px;border-radius:10px;overflow:auto}table{border-collapse:collapse}td,th{border:1px solid #b9c3c0;padding:6px 10px}button,.ic{display:none}a{color:#0a7570}figcaption{font-weight:600}figure{margin:16px 0}i{font-style:normal}</style><h1>${esc(s.baslik)}</h1>${s.mesajlar.map((m) => (m.rol === 'ben' ? `<div class="b">${esc(m.metin).replace(/\n/g, '<br>')}</div>` : `<div>${md(m.metin)}${m.kaynaklar?.length ? `<p>Kaynaklar</p><ol>${m.kaynaklar.map((k) => `<li><a href="${esc(guvenliUrl(k.url))}">${esc(k.baslik)}</a></li>`).join('')}</ol>` : ''}</div>`)).join('')}</html>`; },

  // ---------- Üst çubuk ve durum ----------
  durum() {
    const s = Sohbet.s; if (!s || !$('#gonder .ic')) return; const b = bagliMotorlar(); const son = Zeka.son; const mn = b.length ? (A.motor !== 'oto' && b.includes(A.motor) ? A.motor : b[0]) : null;
    $('#ust-ad b').textContent = this.g === 'sohbet' ? s.baslik || (s.mesajlar.length ? 'Sohbet' : 'TURBOX Zekâ') : this.sayfalar[this.g][0];
    $('#ust-ad span').textContent = this.g !== 'sohbet' ? '' : Sohbet.is ? 'Yanıtlıyor' : mn ? `${son && son.motor === mn ? modelAd(son.model) : MOTOR[mn].ad}` : 'Açık kaynak modu';
    const d = DUZEY[A.duzey] || DUZEY.dengeli; $('#duzey-ac').innerHTML = `${ic(d[1])}<span>${d[0]}</span>${ic('chevron-down')}`; $('#duzey-ac').hidden = this.g !== 'sohbet'; $('#duzey-ac').setAttribute('aria-label', 'Zekâ düzeyi: ' + d[0]); $('#sohbet-menu').hidden = this.g !== 'sohbet' || !s.mesajlar.length;
    const y = $('#yaz').value.trim() || Sohbet.ekler.length; const g = $('#gonder'); const hal = Sohbet.is ? 'dur' : y ? 'gonder' : 'konus'; if (g.dataset.hal !== hal) { g.dataset.hal = hal; g.innerHTML = ic({ dur: 'square', gonder: 'arrow-up', konus: 'audio-lines' }[hal]); g.setAttribute('aria-label', { dur: 'Yanıtı durdur', gonder: 'Gönder', konus: 'Sesli sohbeti başlat' }[hal]); }
    $('#baglanti-dugme').innerHTML = `<i class="nokta${b.length ? '' : ' yok'}"></i><span><b>${b.length ? b.map((x) => MOTOR[x].ad).join(', ') : 'Yapay zeka bağlı değil'}</b><small>${!b.length ? 'Bağlamak için dokun' : yalnizHazir() ? (hazirDolu() && yedekVar() ? 'Doldu, topluluk ağı yanıtlıyor' : 'Anahtarsız, ücretsiz') : 'Bağlı'}</small></span>`;
    const u = $('#uyari'); const uy = this.g !== 'sohbet' ? '' : claudeModu() ? (s.mesajlar.length ? '' : '<b>Claude ile çalışıyor</b> İlk mesajda izin sorulur. Yanıtlar senin Claude kullanım hakkından düşer.') : Kisit.ag ? '<b>Bu önizlemede yapay zeka çalışmaz</b> Dosyayı tarayıcıda açman gerekiyor. Nasıl açılacağına bak.' : !b.length ? '<b>Yapay zekayı ücretsiz bağla</b> Şimdilik yalnızca açık kaynaklardan bulabiliyorum.' : yalnizHazir() && !s.mesajlar.length ? '<b>Çok daha zeki yanıtlar için ücretsiz anahtar bağla</b> Mesajların Pollinations servisine, orası doluysa gönüllülerin topluluk ağına gider. Özel bilgi yazma.' : ''; if (u.dataset.t !== uy) { u.dataset.t = uy; u.innerHTML = uy && `<button>${ic('plug')}<span>${uy}</span>${ic('chevron-right')}</button>`; if (uy) $('button', u).onclick = () => (claudeModu() ? Ayarlar.ac('baglanti') : Kisit.ag ? nasilAcilir() : Kurulum.ac()); }
    document.body.classList.toggle('calisiyor', !!Sohbet.is); this.modCiz();
  },
  modCiz() { const k = $('#modlar'); if (!k.children.length) { k.innerHTML = Object.entries(MOD).map(([i, [a, ik, t]]) => `<button type="button" class="mod" data-mod="${i}" title="${t}" aria-pressed="false">${ic(ik)}<span>${a}</span></button>`).join(''); k.onclick = (e) => { const b = e.target.closest('[data-mod]'); if (b) this.modSec(b.dataset.mod); }; } $$('.mod', k).forEach((b) => b.setAttribute('aria-pressed', b.dataset.mod === Sohbet.mod)); $('#yaz').placeholder = { dusun: 'Zor bir soru sor', arastir: 'Neyi araştırayım?', konsey: 'Konsey neyi tartışsın?' }[Sohbet.mod] || 'Bir şey sor ya da iste'; },
  modSec(m, tut) { Sohbet.mod = Sohbet.mod === m && !tut ? '' : m; Ses.cal('tik'); titret(); if (Sohbet.mod && !tut) bildir(MOD[m][2]); this.modCiz(); },
  duzeyMenu(yer) {
    const b = bagliMotorlar();
    Menu.ac(yer, [{ baslik: 'Zekâ düzeyi' }, ...Object.entries(DUZEY).map(([k, [ad, ik, alt]]) => ({ ad, ik, alt, sec: A.duzey === k, f: () => { ayarKaydet({ duzey: k }); this.durum(); } })), { baslik: 'Kişilik' }, ...Object.entries(KISILIK).slice(0, 14).map(([k, x]) => ({ ad: x.ad, ik: x.ik || 'user', sec: A.kisilik === k, f: () => { ayarKaydet({ kisilik: k }); bildir(`Artık ${x.ad} olarak yanıtlıyor`, 'tamam'); this.durum(); } })), b.length > 1 && { baslik: 'Motor' }, ...(b.length > 1 ? [['oto', 'Otomatik'], ...b.map((x) => [x, MOTOR[x].ad])].map(([k, ad]) => ({ ad, ik: k === 'oto' ? 'sparkles' : 'plug', sec: A.motor === k, f: () => { ayarKaydet({ motor: k }); this.durum(); } })) : []), { ad: 'Tüm ayarlar', ik: 'settings', f: () => Ayarlar.ac('zeka') }]);
  },

  // ---------- Giriş ekranı ----------
  karsila() {
    const k = $('#karsilama'); const s = new Date().getHours(); const ad = A.isim ? ', ' + A.isim : '';
    const v = s < 5 ? ['Gece kuşu musun', 'Sessiz saatler', 'Uyku tutmadı mı'] : s < 11 ? ['Günaydın', 'Güne nereden başlayalım', 'Kahven hazırsa ben de hazırım'] : s < 17 ? ['Merhaba', 'Neyi kuruyoruz', 'Aklında ne var'] : s < 22 ? ['İyi akşamlar', 'Bu akşam ne keşfedelim', 'Günün sorusu ne'] : ['İyi geceler', 'Son bir fikir daha', 'Gece düşünceleri'];
    const once = LS.get('selam', ''); const se = sec(v.filter((x) => x !== once)); LS.set('selam', se); const soru = /musun|mı$|başlayalım|kuruyoruz|ne var|keşfedelim|sorusu ne/.test(se);
    const gor = LS.get('gorulen', []); let h = ONERI.filter((x) => !gor.includes(x[0])); if (h.length < 4) { h = ONERI; LS.set('gorulen', []); } const on = karistir(h).slice(0, 4); LS.set('gorulen', [...LS.get('gorulen', []), ...on.map((x) => x[0])].slice(-32));
    const m = [['Konuş', 'audio-lines', () => SesliMod.ac()], ['Görsel', 'image', () => this.git('gorsel')], ['Video', 'clapperboard', () => this.git('video')], ['Araştır', 'globe', () => { this.modSec('arastir', true); $('#yaz').focus(); }], ['Atölye', 'code-xml', () => this.git('atolye')], ['Konsey', 'users', () => { this.modSec('konsey', true); $('#yaz').focus(); }], ['Müzik', 'music', () => this.git('muzik')], ['Araçlar', 'wrench', () => this.git('araclar')]];
    k.innerHTML = `<h1>${esc(se + ad)}${soru ? '?' : ''}</h1><div class="rozet"><div class="cark">${this.cark ||= rozetCiz()}</div><button id="rozet-kure" aria-label="Sesli konuş"></button>${m.map(([a, ik], i) => `<button class="madalyon" style="--i:${i}" data-i="${i}"><i>${ic(ik)}</i><span>${a}</span></button>`).join('')}</div><div class="oneriler">${on.map((x, i) => `<button data-o="${i}">${ic(x[1])}<span>${esc(x[0])}</span></button>`).join('')}</div>`;
    k.onclick = (e) => { const b = e.target.closest('[data-i]'), o = e.target.closest('[data-o]'); if (b) { Ses.cal('ac'); titret(); m[b.dataset.i][2](); } else if (o) { const x = on[o.dataset.o]; if (/Fotoğrafımdaki/.test(x[0])) { $('#yaz').value = x[0]; Ekler.sec('image/*'); return; } Sohbet.gonder(x[0], { mod: x[2] || Sohbet.mod }); } else if (e.target.closest('#rozet-kure')) SesliMod.ac(); };
    k.onpointerover = (e) => { if (e.pointerType === 'mouse' && e.target.closest('.madalyon') && !e.target.closest('.madalyon').contains(e.relatedTarget)) Ses.cal('gez'); };
  },

  // ---------- Yazı alanı ----------
  boy() { const y = $('#yaz'); y.style.height = 'auto'; y.style.height = Math.min(y.scrollHeight, Math.round(innerHeight * 0.34)) + 'px'; },
  ekCiz() { const k = $('#ekler'); k.innerHTML = Sohbet.ekler.map((f, i) => `<span class="ek">${f.gorsel ? `<img data-medya="${f.id}" alt="">` : ic(f.ses ? 'audio-lines' : 'file-text')}<b>${esc(f.ad)}</b><button type="button" class="dg" data-i="${i}" aria-label="${esc(f.ad)} dosyasını kaldır">${ic('x')}</button></span>`).join(''); Sohbet.isle(k, true); k.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { Sohbet.ekler.splice(+b.dataset.i, 1); this.ekCiz(); } }; this.durum(); },
  gonder() {
    if (Sohbet.is) return Sohbet.durdur(); const y = $('#yaz'), t = y.value.trim(), d = Sohbet.ekler; if (Ekler.bekleyen) return bildir('Dosya hazırlanıyor, bir saniye.'); if (!t && !d.length) return SesliMod.ac();
    if (t[0] === '/' && this.komut(t)) { y.value = ''; this.boy(); this.durum(); return; }
    Dinle.dur(); $('#dikte').removeAttribute('data-acik'); y.value = ''; Sohbet.ekler = []; LS.del('taslak'); this.boy(); this.ekCiz(); Sohbet.gonder(t, { dosyalar: d }); if (matchMedia('(pointer:coarse)').matches) y.blur();
  },
  // Yazı alanından hızlı komutlar
  komut(t) {
    const [a, ...r] = t.slice(1).split(/\s+/); const g = r.join(' '); const k = sade(a);
    const K = { yeni: () => Sohbet.yeni(), ciz: () => { this.git('gorsel', { istem: g }); }, gorsel: () => this.git('gorsel', { istem: g }), video: () => this.git('video'), film: () => this.git('video', { film: 1 }), oyun: () => this.git('atolye', { istek: g ? g + ' oyunu' : '', basla: !!g }), uygulama: () => this.git('atolye', { istek: g, basla: !!g }), arastir: () => Sohbet.gonder(g, { mod: 'arastir' }), konsey: () => Sohbet.gonder(g, { mod: 'konsey' }), dusun: () => Sohbet.gonder(g, { mod: 'dusun' }), not: () => { Notlar.ekle(g); bildir('Not eklendi', 'tamam'); }, konus: () => SesliMod.ac(), ayar: () => Ayarlar.ac(), yardim: () => Ayarlar.ac('hakkinda') };
    const f = K[k]; if (!f || (/^(arastir|konsey|dusun|not)$/.test(k) && !g)) return false; f(); return true;
  },
  dikte() {
    const b = $('#dikte'), y = $('#yaz'); if (Dinle.acik) { Dinle.tamam(); return; } Konus.sus(); const on = y.value ? y.value.trim() + ' ' : ''; b.dataset.acik = 1; Ses.cal('dinle'); titret();
    const bit = () => { delete b.dataset.acik; this.boy(); this.durum(); };
    Dinle.bas({ ara: (t) => { if (!/…$/.test(t)) { y.value = on + t; this.boy(); } else y.placeholder = t; }, son: (t) => { y.value = on + t; if (!t) y.value = on.trim(); bit(); y.focus(); Ses.cal('sus'); }, hata: (h) => { bit(); bildir(h, 'hata', 5000); } });
  },
  ekMenu(yer) {
    Menu.ac(yer, [
      { ad: 'Fotoğraf', ik: 'image', f: () => Ekler.sec('image/*') }, { ad: 'Kamera', ik: 'camera', f: () => Ekler.kamera() }, { ad: 'Dosya', ik: 'paperclip', alt: 'PDF, Word, metin, kod, tablo, ses', f: () => Ekler.sec('') }, { ad: 'Notlarımdan ekle', ik: 'notebook-pen', f: () => Ekler.nottan() },
      { baslik: 'Üret' }, { ad: 'Görsel', ik: 'image', f: () => this.git('gorsel', { istem: $('#yaz').value }) }, { ad: 'Film', ik: 'clapperboard', f: () => this.git('video', { film: 1 }) }, { ad: 'Uygulama ya da oyun', ik: 'code-xml', f: () => this.git('atolye', { istek: $('#yaz').value }) }, { ad: 'İstem kütüphanesi', ik: 'book-open', f: () => Istemler.ac() },
    ]);
  },
};

// Dönen kakma halkası: her sedef parçası ayrı renkte, gerçek kakmadaki gibi
function rozetCiz() {
  const SD = ['#f7efe4', '#cfeae3', '#f3d3df', '#d5dff7', '#fbe9c4', '#c8e8ee', '#ecd9f2', '#e4f0d6']; const c = 200; const n = (a, r) => { const t = a * Math.PI / 180; return `${(c + Math.cos(t) * r).toFixed(1)} ${(c + Math.sin(t) * r).toFixed(1)}`; }; let d = '', o = '';
  for (let i = 0; i < 48; i++) { const a = i * 7.5; d += `<path d="M${n(a, 197)}L${n(a + 3.2, 188)}L${n(a, 179)}L${n(a - 3.2, 188)}z" fill="${SD[(i * 5) % 8]}" opacity="${0.55 + ((i * 7) % 9) / 20}"/>`; if (i % 2) d += `<path d="M${n(a - 3.75, 192)}L${n(a - 3.75 - 1.1, 188)}L${n(a - 3.75, 184)}L${n(a - 3.75 + 1.1, 188)}z" class="k1"/>`; }
  let y = ''; for (const s of [3, 5, 6]) for (let i = 0; i < 16; i++) y += `M${n(i * 22.5, 174)}L${n((i + s) * 22.5, 174)}`;
  for (let i = 0; i < 32; i++) { const a = i * 11.25; o += `<path d="M${n(a - 5, 86)}L${n(a, 98)}L${n(a + 5, 86)}z" fill="${SD[(i * 3) % 8]}" opacity="${0.5 + ((i * 5) % 7) / 16}"/>`; }
  return `<svg viewBox="0 0 400 400" class="dis" aria-hidden="true"><circle cx="200" cy="200" r="176" class="c"/><circle cx="200" cy="200" r="199" class="c"/>${d}<path d="${y}" class="y"/></svg><svg viewBox="0 0 400 400" class="ic1" aria-hidden="true"><circle cx="200" cy="200" r="84" class="c"/><circle cx="200" cy="200" r="100" class="c"/>${o}</svg>`;
}

// ---------- Ekler: fotoğraf, PDF, Word, metin, ses ----------
const Ekler = {
  bekleyen: 0,
  async sec(kabul) { this.ekle(await dosyaSec(kabul, true)); },
  async ekle(l) {
    if (!l?.length) return; if (Arayuz.g !== 'sohbet') Arayuz.git('sohbet');
    for (const f of [...l].slice(0, 10)) { this.bekleyen++; try { const e = await this.oku(f); if (e) { Sohbet.ekler.push(...[].concat(e)); Arayuz.ekCiz(); } } catch (h) { console.warn(h); bildir(`${f.name}: ${h instanceof ZekaHata ? h.message : h.message || 'okunamadı'}`, 'hata', 5000); } this.bekleyen--; }
    if (matchMedia('(pointer:fine)').matches) $('#yaz').focus();
  },
  async oku(f) {
    const ad = f.name || 'dosya', uz = (ad.match(/\.(\w+)$/) || [])[1]?.toLowerCase() || ''; if (f.size > 40e6) throw new Error('dosya 40 MB sınırını aşıyor');
    if (/^image\//.test(f.type) || /^(png|jpe?g|webp|gif|bmp|heic|avif)$/.test(uz)) { let b; try { b = await gorselKucult(f, 1568, 0.88); } catch { throw new Error('bu görsel biçimi açılamadı'); } const m = await Medya.ekle(b, { tur: 'ek', istem: ad }); return { id: m.id, ad, gorsel: true }; }
    const kirp = (t) => { if (!t.trim()) throw new Error('içinde okunabilir metin yok'); if (t.length > 80000) bildir(`${ad} uzun, ilk 80.000 karakteri alındı.`); return { ad, yazi: t.slice(0, 80000) }; };
    if (uz === 'pdf' || f.type === 'application/pdf') { bildir('PDF okunuyor'); return this.pdf(f, ad, kirp); }
    if (uz === 'docx') return kirp(this.wordMetni(await this.zipten(f, 'word/document.xml')));
    if (uz === 'pptx') { let t = ''; for (let i = 1; i < 80; i++) { const x = await this.zipten(f, `ppt/slides/slide${i}.xml`).catch(() => ''); if (!x) break; t += `Slayt ${i}: ${this.wordMetni(x.replace(/<\/a:p>/g, '</w:p>'))}\n`; } return kirp(t); }
    if (/^(audio|video)\//.test(f.type)) { bildir('Ses yazıya çevriliyor'); return { ...kirp(await sestenYazi(f)), ses: true }; }
    const b = new Uint8Array(await f.slice(0, 4000).arrayBuffer()); if (b.includes(0)) throw new Error('bu dosya türü desteklenmiyor'); return kirp(await f.text());
  },
  wordMetni: (x) => { const d = document.createElement('textarea'); d.innerHTML = x.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, ''); return d.value; },
  // Word dosyası bir zip'tir: tarayıcının kendi açıcısı yeter
  async zipten(f, yol) {
    const b = await f.arrayBuffer(), v = new DataView(b); let e = b.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('dosya bozuk'); let p2 = v.getUint32(e + 16, true); const say = v.getUint16(e + 10, true);
    for (let i = 0; i < say; i++) { const n = v.getUint16(p2 + 28, true), x = v.getUint16(p2 + 30, true), y = v.getUint16(p2 + 32, true); const ad = new TextDecoder().decode(new Uint8Array(b, p2 + 46, n)); if (ad === yol) { const m = v.getUint16(p2 + 10, true), s = v.getUint32(p2 + 20, true), o = v.getUint32(p2 + 42, true); const bas = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true); const d = new Blob([new Uint8Array(b, bas, s)]); return m === 0 ? d.text() : new Response(d.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } p2 += 46 + n + x + y; }
    throw new Error('beklenen içerik yok');
  },
  async pdf(f, ad, kirp) {
    const K = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/'; let L; try { L = await import(K + 'pdf.min.mjs'); } catch { throw new Error('PDF okuyucu indirilemedi, bağlantını kontrol et'); } L.GlobalWorkerOptions.workerSrc = K + 'pdf.worker.min.mjs';
    const d = await L.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise; let t = ''; for (let i = 1; i <= Math.min(d.numPages, 80) && t.length < 80000; i++) { const s = await (await d.getPage(i)).getTextContent(); t += `\n[Sayfa ${i}]\n` + s.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join(''); }
    if (t.replace(/\[Sayfa \d+\]/g, '').trim().length > 40) return kirp(t);
    const g = []; for (let i = 1; i <= Math.min(4, d.numPages); i++) { const s = await d.getPage(i), w = s.getViewport({ scale: 1.6 }); const c = document.createElement('canvas'); c.width = w.width; c.height = w.height; await s.render({ canvasContext: c.getContext('2d'), viewport: w }).promise; const m = await Medya.ekle(await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)), { tur: 'ek', istem: ad }); g.push({ id: m.id, ad: `${ad} s.${i}`, gorsel: true }); } return g;
  },
  async kamera() {
    let a; try { a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }); } catch { const l = await dosyaSec('image/*'); return this.ekle(l); }
    const w = Pencere.ac('Fotoğraf çek', `<div class="kamera"><video playsinline muted autoplay></video><button class="cek" aria-label="Çek"></button></div>`, { sinif: 'genis', kapaninca: () => a.getTracks().forEach((x) => x.stop()) }); const v = $('video', w.alan); v.srcObject = a;
    $('.cek', w.alan).onclick = async () => { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); w.kapat(); Ses.cal('tik'); this.ekle([new File([b], 'kamera.jpg', { type: 'image/jpeg' })]); };
  },
  nottan() { if (!Notlar.l.length) return bildir('Henüz notun yok.'); const w = Pencere.ac('Not seç', `<div class="sec-liste">${Notlar.l.map((n) => `<button data-n="${n.id}">${esc(n.t.slice(0, 160))}</button>`).join('')}</div>`); w.alan.onclick = (e) => { const b = e.target.closest('[data-n]'); if (!b) return; const n = Notlar.l.find((x) => x.id === b.dataset.n); Sohbet.ekler.push({ ad: n.t.slice(0, 24), yazi: n.t }); Arayuz.ekCiz(); w.kapat(); }; },
};

// ---------- İstem kütüphanesi: hazırlar + kullanıcının kendi istemleri ----------
const Istemler = {
  hazir: [['Fikrimi çürüt', 'Aşağıdaki fikrime en güçlü 5 itirazı getir, sonra hangisinin gerçekten önemli olduğunu söyle:\n\n'], ['Bana öğret', 'Bana şu konuyu sıfırdan öğret. Her adımdan sonra anlayıp anlamadığımı bir soruyla sına, cevabımı bekle:\n\n'], ['Karar tablosu', 'Şu seçenekler arasında karar vereceğim. Ölçütleri belirle, puanlı bir tablo yap ve net bir öneri ver:\n\n'], ['Oyun tasarım belgesi', 'Şu oyun fikri için ana mekanik, ilerleme, 10 seviye, ses ve görsel yönü içeren bir tasarım belgesi yaz:\n\n'], ['Kodumu incele', 'Bu kodu incele. Gerçek hataları önem sırasıyla göster, düzeltilmiş tam halini ver:\n\n'], ['Rol yap', 'Şu karakteri canlandır ve karakterden çıkmadan benimle konuş:\n\n'], ['Mülakat provası', 'Şu iş için bana tek tek mülakat soruları sor, her cevabımı puanla ve daha iyisini göster:\n\n'], ['Kök neden', 'Şu sorunun kök nedenini 5 neden yöntemiyle bul ve kalıcı çözüm öner:\n\n'], ['Video senaryosu', 'Şu konuda 60 saniyelik dikey video senaryosu yaz: ilk 3 saniye kancası, sahne sahne görüntü ve metin:\n\n'], ['Sade anlat', 'Şunu 10 yaşındaki birine, sonra bir üniversite öğrencisine, sonra bir uzmana anlat:\n\n'], ['Tartışma', 'Şu konuda karşı tarafı savun. Her mesajımda en zayıf noktama saldır:\n\n'], ['Zihin haritası', 'Şu konunun zihin haritasını iç içe liste olarak çıkar, en az üç seviye olsun:\n\n']],
  ac() {
    const oz = LS.get('istemler', []); const w = Pencere.ac('İstem kütüphanesi', `<div class="sec-liste">${[...oz.map((x) => [...x, 1]), ...this.hazir].map(([a, t, o], i) => `<div class="i-satir"><button data-i="${i}"><b>${esc(a)}</b><small>${esc(t.trim().slice(0, 110))}</small></button>${o ? `<button class="dg" data-sil="${i}" aria-label="Sil">${ic('trash-2')}</button>` : ''}</div>`).join('')}</div><div class="satir sag"><button class="bt" data-yeni>${ic('plus')}Kendi istemimi ekle</button></div>`); const h = [...oz, ...this.hazir];
    w.alan.onclick = async (e) => { const b = e.target.closest('[data-i]'), s = e.target.closest('[data-sil]'); if (s) { oz.splice(+s.dataset.sil, 1); LS.set('istemler', oz); w.kapat(); this.ac(); } else if (b) { w.kapat(); Arayuz.git('sohbet'); const y = $('#yaz'); y.value = h[b.dataset.i][1] + y.value; Arayuz.boy(); Arayuz.durum(); y.focus(); y.setSelectionRange(y.value.length, y.value.length); } else if (e.target.closest('[data-yeni]')) { const ad = await Pencere.sor('İstemin adı'); if (!ad) return; const t = await Pencere.sor('İstemin metni', '', 'Yapay zekaya ne denecek?'); if (!t) return; LS.set('istemler', [[ad.slice(0, 40), t + '\n\n'], ...oz]); w.kapat(); this.ac(); } };
  },
};

// ---------- Komut paleti (Ctrl+K) ----------
const Palet = {
  ac() {
    if ($('.palet')) return; const K = [['Yeni sohbet', 'plus', () => Sohbet.yeni()], ['Sesli sohbet', 'audio-lines', () => SesliMod.ac()], ...Object.entries(Arayuz.sayfalar).map(([k, [a, i]]) => [a, i, () => Arayuz.git(k)]), ...Object.entries(MOD).map(([k, [a, i]]) => [`${a} modu`, i, () => { Arayuz.git('sohbet'); Arayuz.modSec(k, true); $('#yaz').focus(); }]), ...ARACLAR.filter((x) => !(claudeModu() && x.agli)).map((x) => [x.ad, x.ik, () => Araclar.calistir(x.id)]), ['İstem kütüphanesi', 'book-open', () => Istemler.ac()], ...Object.entries(TEMA).map(([k, x]) => [`Tema: ${x[0]}`, 'palette', () => { ayarKaydet({ tema: k, vurgu: '' }); temaUygula(); }]), ...Ayarlar.sekme.map(([k, a, i]) => [`Ayarlar: ${a}`, i, () => Ayarlar.ac(k)])];
    const w = Pencere.ac('Hızlı komut', `<input class="gr" autofocus placeholder="Komut ya da sohbet ara" aria-label="Komut ya da sohbet ara"><div class="sec-liste"></div>`, { sinif: 'palet' }); const i = $('input', w.alan), l = $('.sec-liste', w.alan); let sn = [], se = 0;
    const ciz = () => { const q = sade(i.value); sn = [...K.filter((x) => !q || sade(x[0]).includes(q)), ...Sohbet.l.filter((s) => q && sade(s.baslik).includes(q)).map((s) => [s.baslik, 'send-horizontal', () => Sohbet.ac(s.id)])].slice(0, 40); if (q && !sn.length) sn = [[`"${i.value}" diye sor`, 'sparkles', () => { Arayuz.git('sohbet'); Sohbet.gonder(i.value); }]]; se = sinir(se, 0, sn.length - 1); l.innerHTML = sn.map((x, n) => `<button data-n="${n}"${n === se ? ' data-sec' : ''}>${ic(x[1])}<span>${esc(x[0])}</span></button>`).join(''); $('[data-sec]', l)?.scrollIntoView({ block: 'nearest' }); }; const git = (n) => { w.kapat(); sn[n]?.[2](); };
    i.oninput = () => { se = 0; ciz(); }; i.onkeydown = (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); se++; ciz(); } else if (e.key === 'ArrowUp') { e.preventDefault(); se--; ciz(); } else if (e.key === 'Enter') { e.preventDefault(); git(se); } }; l.onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) git(+b.dataset.n); }; ciz();
  },
};

// ---------- Mesaj düğmeleri ----------
const kodAl = (b) => Kod.bloklar[b.closest('[data-kod]')?.dataset.kod];
const nasilAcilir = () => Pencere.ac('Uygulama nasıl açılır?', `<p>${Kisit.ag ? KISIT_YAZI : 'Yapay zeka servislerine ulaşılamadı. İnternetin açıksa dosyayı açan uygulama interneti engelliyor olabilir.'}</p><h2>Claude içinde</h2><p>Bu dosyayı Claude yaptıysa sana bir de TURBOX Zekâ sayfası bağlantısı verdi. O sayfa telefonda da anahtarsız çalışır.</p><h2>Android ve bilgisayar</h2><p>Dosyayı indir, indirilenlerde index.html dosyasına dokun ve Chrome ile aç.</p><h2>iPhone ve iPad</h2><p>Safari indirilmiş HTML dosyalarını uygulama gibi çalıştırmaz. Dosyanın bir web adresinde durması gerekir: GitHub Pages gibi ücretsiz bir yere yükleyip adresini Safari'de aç.</p>`, { sinif: 'dar' });
const Eylem = {
  'kod-ac'(b) { const k = kodAl(b); if (!k) return; const w = Pencere.ac(k.ad, `<div class="onizle"></div><div class="satir"><button class="bt ana" data-x="indir">${ic('download')}${esc(k.ad)}</button>${k.dil === 'svg' ? '' : `<button class="bt" data-x="atolye">${ic('code-xml')}Atölyede geliştir</button><button class="bt" data-x="tam">${ic('maximize-2')}Tam ekran</button>`}</div>`, { sinif: 'genis' }); $('.onizle', w.alan).append(Atolye.cerceve(k.kod)); w.alan.onclick = (e) => { const x = e.target.closest('[data-x]')?.dataset.x; if (x === 'indir') indir(k.kod, k.ad, 'text/html;charset=utf-8'); else if (x === 'atolye') { w.kapat(); Arayuz.git('atolye', { kod: k.kod }); } else if (x === 'tam') { w.kapat(); Atolye.tamEkran(k.kod); } }; },
  async 'kod-cal'(b) { const k = kodAl(b); if (!k) return; b.disabled = true; const r = await kumHavuzu(k.kod); b.disabled = false; const f = b.closest('.kod'); $('.cikti', f)?.remove(); const o = el(`<pre class="cikti${r.h ? ' hatali' : ''}"></pre>`); o.textContent = [r.l?.join?.('\n') ?? r.l, r.s, r.h].filter((x) => x !== undefined && x !== '' && x !== null).join('\n') || 'Çıktı yok'; f.append(o); },
  'kod-indir'(b) { const k = kodAl(b); if (k) indir(k.kod, k.ad, /html/.test(k.dil) ? 'text/html;charset=utf-8' : undefined); },
  'kod-kopya'(b) { const k = kodAl(b); if (k) kopyala(k.kod); },
  atif(b) { const a = $(`.kaynaklar [data-n="${b.dataset.n}"]`, b.closest('article')); if (!a) return; a.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); a.classList.remove('parla'); void a.offsetWidth; a.classList.add('parla'); },
  yenile(b, m) { Sohbet.yenile(m.id); }, topluluk(b, m) { ayarKaydet({ hordeAcik: true }); Olay.emit('motor'); Sohbet.yenile(m.id); }, nasil() { nasilAcilir(); }, bagla() { if (bagliMotorlar().length && !yalnizHazir()) Ayarlar.ac('baglanti'); else Kurulum.ac(); }, duzenle(b, m) { if (Sohbet.is) return; Sohbet.duzenle(m.id); }, kopya(b, m) { kopyala(m.metin); }, buyut(b) { if (b.dataset.medya) Galeri.ac(b.dataset.medya); }, sor(b) { Sohbet.gonder(b.textContent); },
  oku(b, m) { if (Konus.calisiyor && this.okunan === m.id) { Konus.sus(); return; } this.okunan = m.id; Konus.hazirla(); Konus.soyle(m.metin); $$('[data-okunuyor]').forEach((x) => { delete x.dataset.okunuyor; }); b.dataset.okunuyor = 1; b.innerHTML = ic('volume-x'); },
  donustur(b, m) {
    const son = Sohbet.s.mesajlar.at(-1) === m; const y = (ad, ik, t) => ({ ad, ik, f: () => (son ? Sohbet.yenile(m.id, `Az önceki yanıtın şuydu:\n${m.metin.slice(0, 6000)}\n\nBunu şöyle yeniden yaz: ${t}`) : Sohbet.gonder(`Şu yanıtını ${t}:\n\n> ${m.metin.slice(0, 1500).replace(/\n/g, '\n> ')}`)) });
    Menu.ac(b, [y('Daha kısa', 'minimize-2', 'en önemli bilgileri koruyarak üçte bir uzunluğa indir'), y('Daha ayrıntılı', 'maximize-2', 'somut örnek ve gerekçe ekleyerek derinleştir'), y('Daha basit', 'graduation-cap', '10 yaşındaki birinin anlayacağı dille anlat'), y('Başka açıdan', 'git-branch', 'tamamen farklı bir bakış açısından ele al'), y('Hatasını bul', 'bug', 'yanlış, eksik ve şüpheli noktaları tek tek denetle, düzeltilmiş halini ver'), y('Tablo yap', 'chart-column', 'karşılaştırmalı bir tabloya dönüştür'), y('İngilizceye çevir', 'languages', 'doğal bir İngilizceye çevir'), { ad: 'Bilgi kartı yap', ik: 'layers', f: () => Araclar.calistir('kartlar', { konu: m.metin.slice(0, 4000) }) }, { ad: 'Bundan görsel üret', ik: 'image', f: () => Arayuz.git('gorsel', { istem: duzMetin(m.metin).slice(0, 400) }) }, { ad: 'Bundan film yap', ik: 'clapperboard', f: () => { Arayuz.git('video', { film: 1 }); $('#f-konu').value = duzMetin(m.metin).slice(0, 900); } }]);
  },
  paylas(b, m) { const d = duzMetin(m.metin); Menu.ac(b, [navigator.share && { ad: 'Paylaş', ik: 'share-2', f: () => navigator.share({ text: m.metin }).catch(() => {}) }, { ad: 'Düz metin kopyala', ik: 'copy', f: () => kopyala(d) }, { ad: 'Dosya olarak indir', ik: 'download', f: () => indir(m.metin, 'yanit.md') }, { ad: 'Notlara ekle', ik: 'notebook-pen', f: () => { Notlar.ekle(m.metin); bildir('Notlara eklendi', 'tamam'); } }, Konus.kaynak() !== 'cihaz' && { ad: 'Ses dosyası yap', ik: 'audio-lines', f: async () => { bildir('Ses hazırlanıyor'); try { const p2 = []; for (const x of Konus.parcala(d).slice(0, 40)) p2.push(await Konus.bulut(x)); const t = p2[0].type; const y = /wav/.test(t) && p2.length > 1 ? await wavBirlestir(p2) : new Blob(p2, { type: t }); await Medya.ekle(y, { tur: 'ses', ad: d.slice(0, 40) }); indir(y, 'yanit.' + (/wav/.test(t) ? 'wav' : 'mp3')); } catch (h) { bildir(hataYorumla(h).message, 'hata'); } } }]); },
  surum(b, m) { const v = m.surumler; m.metin = v[(v.indexOf(m.metin) + 1) % v.length]; Sohbet.tazele(m); Sohbet.kaydet(); },
  'beste-cal'(b, m) { Muzik.dugme(b, m.medya[b.closest('[data-beste]').dataset.beste].v); }, 'beste-indir'(b, m) { Muzik.indir(m.medya[b.closest('[data-beste]').dataset.beste].v); },
};
async function wavBirlestir(l) { const c = Ses.ctx(); const b = await Promise.all(l.map(async (x) => c.decodeAudioData(await x.arrayBuffer()))); const n = b.reduce((a, x) => a + x.length, 0); const y = c.createBuffer(1, n, b[0].sampleRate); let o = 0; for (const x of b) { y.getChannelData(0).set(x.getChannelData(0), o); o += x.length; } return wavYap(y); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (!b || !Eylem[b.dataset.e]) return; const a = b.closest('article[data-id]'); const m = a && Sohbet.bul(a.dataset.id); if (!m && !/^(kod-|bagla|buyut)/.test(b.dataset.e)) return; Ses.cal('tik'); Eylem[b.dataset.e](b, m); });
Olay.on('konus', (a) => { if (!a) $$('[data-okunuyor]').forEach((b) => { delete b.dataset.okunuyor; b.innerHTML = ic('volume-2'); }); });
