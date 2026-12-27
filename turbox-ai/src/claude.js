// ---------- Claude sayfası: uygulama claude.ai'de açıkken anahtarsız çalışır ----------
// Orada sayfa dış servislere çıkamaz. Soruları platformun kendi köprüsü Claude'a iletir, kullanım hakkı bakan kişinindir.
const SAYFADA = !!window.claude?.use;
const AGSIZ_ARAC = /^(sayfa_oku|haber_ara|akademik_ara|hava_durumu|doviz_kripto|gorsel_ara|video_uret|ses_ara)$/;
const CLAUDE_HATA = {
  not_granted: ['izin', "Claude'a sorma izni verilmedi. Sayfayı yenile, sorulunca izin ver."],
  session_expired: ['izin', "Claude oturumun kapanmış. Sayfayı yenileyip yeniden giriş yap."],
  sampling_disabled: ['izin', 'Bu hesapta Claude şu an kullanılamıyor.'],
  refused: ['istek', 'Claude bu isteği yanıtlamadı. Başka türlü sormayı dene.'],
  prompt_too_large: ['istek', 'Sohbet çok uzadı. Yeni bir sohbet açıp sürdür.'],
  image_rejected: ['istek', 'Bu görsel okunamadı. Başka bir görsel dene.'],
  empty_completion: ['sunucu', 'Claude boş yanıt verdi. Soruyu biraz değiştir.'],
};
function claudeHata(e) {
  if (e instanceof ZekaHata) return e; const k = e?.code; if (k === 'cancelled') return new ZekaHata('iptal', 'Durduruldu');
  if (k === 'rate_limited') return Object.assign(new ZekaHata('kota', e.reason === 'usage_limit' ? 'Claude kullanım hakkın şimdilik doldu. Hakkın yenilenince sürdürebilirsin.' : 'Art arda çok soru gitti. Biraz bekleyip tekrar dene.'), { ic: k });
  if (/^(not_declared|capability_|tools_un|images_un|web_search_un)/.test(k)) return Object.assign(new ZekaHata('izin', 'Claude bu görünümde kullanılamıyor. Sayfayı Claude içinde yeniden aç.'), { ic: k });
  const h = CLAUDE_HATA[k]; if (!h) console.warn('Claude', k, e?.message || e);
  const y = h ? new ZekaHata(h[0], h[1]) : new ZekaHata('sunucu', k === 'invalid_request' ? 'Claude bu isteği kabul etmedi. Tekrar dene düğmesi soruyu daha yalın biçimde gönderir.' : "Claude'a ulaşılamadı. Birazdan tekrar dene."); y.ic = k || 'bilinmiyor'; return y;
}
const ClaudeKopru = {
  f: null, sinir: {}, bitti: false, soz: null,
  bas() {
    if (!SAYFADA) return Promise.resolve();
    return (this.soz ||= (async () => {
      window.claude.use('downloads').then((d) => { this.dosya = d; }, () => {});
      try { this.f = await window.claude.use('sample'); if (this.f) this.sinir = (await this.f.limits().catch(() => null)) || {}; } catch { this.f = null; }
      this.bitti = true; delete Katalog.c.claude; LS.del('katalog.claude'); Olay.emit('motor');
    })());
  },
  // Dosya kaydı da köprüden geçer. İzin verilmeyen uzantılar zip içinde gider
  async indir(b, ad) {
    const d = this.dosya || (await window.claude.use('downloads').catch(() => null)); if (!d) return bildir('Bu görünümde dosya kaydedilemiyor. Sayfayı bilgisayarda ya da tarayıcıda aç.', 'hata', 6000);
    let veri = b, isim = ad; if (!/\.(gif|png|jpe?g|webp|mp4|webm|txt|json|md|csv|html|svg|pdf|zip|ics|mp3|m4a)$/i.test(ad)) { veri = await zipYap(b, ad); isim = ad.replace(/\.[^.]*$/, '') + '.zip'; }
    try { await d.save({ filename: isim, data: veri }); bildir(`${isim} kaydedildi`, 'tamam'); } catch (e) {
      if (e?.code === 'declined') return; console.warn('Kayıt', e?.code, e?.message);
      bildir({ rate_limited: 'Önce açık olan kaydetme sorusunu yanıtla.', host_unavailable: 'Claude uygulaması burada dosya kaydedemiyor. Sayfayı tarayıcıda açınca kaydedebilirsin.', too_large: 'Dosya bu görünüm için çok büyük.' }[e?.code] || 'Dosya kaydedilemedi.', 'hata', 6000);
    }
  },
};
// Uygulama Claude köprüsüyle mi çalışıyor? Köprü hazırlanırken de evet sayılır
const claudeModu = () => SAYFADA && (!ClaudeKopru.bitti || !!ClaudeKopru.f);

// Tek dosyalık, sıkıştırmasız zip
async function zipYap(blob, ad) {
  const v = new Uint8Array(await blob.arrayBuffer()), n = new TextEncoder().encode(ad); let c = ~0; for (const x of v) { c ^= x; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } c = ~c >>> 0;
  const g = new Date(), saat = (g.getHours() << 11) | (g.getMinutes() << 5) | (g.getSeconds() >> 1), gun = ((g.getFullYear() - 1980) << 9) | ((g.getMonth() + 1) << 5) | g.getDate();
  const yap = (l) => { const d = new DataView(new ArrayBuffer(l.reduce((a, [b]) => a + b, 0))); let o = 0; for (const [b, x] of l) { if (b === 2) d.setUint16(o, x, true); else d.setUint32(o, x, true); o += b; } return d.buffer; };
  const ortak = [[2, 20], [2, 0x800], [2, 0], [2, saat], [2, gun], [4, c], [4, v.length], [4, v.length], [2, n.length], [2, 0]];
  const bas = yap([[4, 0x04034b50], ...ortak]), dizin = yap([[4, 0x02014b50], [2, 20], ...ortak, [2, 0], [2, 0], [2, 0], [4, 0], [4, 0]]); const konum = bas.byteLength + n.length + v.length;
  return new Blob([bas, n, v, dizin, n, yap([[4, 0x06054b50], [2, 0], [2, 0], [2, 1], [2, 1], [4, dizin.byteLength + n.length], [4, konum], [2, 0]])], { type: 'application/zip' });
}

// Sistem yönergesi ayrı gönderilemez: ilk kullanıcı turu olur. Araçları platform çağırır, sonucu kendisi modele döndürür
async function claudeCagri(model, ist, cb) {
  const K = ClaudeKopru, t = [], g = []; if (!K.f) throw new ZekaHata('izin', CLAUDE_HATA.sampling_disabled[1]);
  for (const m of ist.mesajlar) {
    let y = metinAl(m.content); const u = Array.isArray(m.content) ? m.content.filter((x) => x.type === 'image_url') : [];
    if (u.length) { if (K.sinir.images) { g.push(...u.map((x) => dataBlob(x.image_url.url))); y += `\n[Bu mesajda ${u.length} görsel var]`; } else y += '\n[Kullanıcı görsel ekledi ama bu görünümde görsel gönderilemiyor. Bunu kısaca söyle.]'; }
    if (y.trim()) t.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.role === 'system' ? 'Uyman gereken yönerge:\n' + y : y });
  }
  if (t[0]?.role !== 'user') t.unshift({ role: 'user', content: 'Merhaba' }); if (t.at(-1).role !== 'user') t.push({ role: 'user', content: 'Devam et.' });
  const o = { cache: false, onText: ({ delta }) => { if (!ist.signal?.aborted) cb.metin?.(delta); } }; if (ist.signal) o.signal = ist.signal;
  if (ist.ufak) o.modelTier = 'quick'; else if (model === 'dahi') o.modelTier = 'complex'; else if (model === 'hizli') o.effort = 'low';
  if (g.length) o.images = g.slice(-K.sinir.images.maxCount);
  if (ist.webde) o.webSearch = true;
  else if (ist.araclar?.length && ist.calistir && K.sinir.tools) o.tools = ist.araclar.slice(0, K.sinir.tools.maxCount).map(({ function: f }) => ({ name: f.name, description: f.description.slice(0, 900), inputSchema: f.parameters, execute: (a, b) => ist.calistir(f.name, a || {}, b?.signal) }));
  try { const r = await K.f(t, o); return { metin: r.text, dusunce: '', cagrilar: [], kesik: !!r.truncated, kaynaklar: r.sources || [] }; } catch (e) {
    if (e?.code === 'refused') cb.sil?.();
    // Araçlı istek kabul edilmediyse kullanıcının bir sonraki denemesi araçsız gider
    if (o.tools && /^(invalid_request|tools_unavailable|upstream_error)$/.test(e?.code)) K.yalin = true;
    throw claudeHata(e);
  }
}
MotorArama.claude = async (s, signal) => {
  if (!ClaudeKopru.sinir.webSearch) throw new ZekaHata('model', 'Bu görünümde web araması kapalı.');
  const r = await claudeCagri('dengeli', { webde: true, signal, mesajlar: [{ role: 'user', content: `Web'de ara ve bulduğun güncel bilgileri sayı, tarih ve adlarla, kısa maddeler halinde özetle. Bugün ${new Date().toLocaleDateString('tr-TR', { dateStyle: 'long' })}. Konu: ${s}` }] }, {});
  const l = r.kaynaklar.filter((x) => /^https?:/i.test(x.url)).map((x) => ({ baslik: x.title || new URL(x.url).hostname, url: x.url })); return { metin: r.metin, kaynaklar: l.length ? l : baglantilar(r.metin) };
};

// ---------- Claude ile çizim: model SVG yazar, burada temizlenip resme çevrilir ----------
async function svgResim(svg, w, h) {
  const b = new DOMParser().parseFromString(svg, 'image/svg+xml'), k = b.documentElement; if (k.nodeName !== 'svg' || b.querySelector('parsererror')) throw new ZekaHata('sunucu', 'Çizim bozuk geldi, tekrar dene.');
  for (const e of [...k.querySelectorAll('script,foreignObject,iframe,image,a,style')]) if (e.nodeName !== 'style' || /@import|url\(\s*['"]?(?!#)/i.test(e.textContent)) e.remove();
  for (const e of [k, ...k.querySelectorAll('*')]) for (const a of [...e.attributes]) if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !a.value.trim().startsWith('#')) || /url\(\s*['"]?(?!#|['"]#)/i.test(a.value)) e.removeAttribute(a.name);
  if (!k.getAttribute('viewBox')) k.setAttribute('viewBox', `0 0 ${w} ${h}`); k.setAttribute('width', w); k.setAttribute('height', h); k.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(k)], { type: 'image/svg+xml' }));
  try { const im = await gorselYukle(u); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); return await new Promise((ok, no) => c.toBlob((s) => (s ? ok(s) : no(new ZekaHata('sunucu', 'Çizim resme çevrilemedi.'))), 'image/png')); } finally { URL.revokeObjectURL(u); }
}
GorselMotor.claude = async ({ istem, oran, kaynak, kalite, signal, ilerle }) => {
  const [w, h] = ORAN[oran]; let n = 0; ilerle?.('Claude çiziyor');
  const soru = `Usta bir illüstratörsün. Şu tarifi tek bir SVG illüstrasyon olarak çiz: ${istem}

Kurallar:
- viewBox="0 0 ${w} ${h}"; kompozisyon tuvali kenardan kenara doldursun.
- Önce planla: arka plan, orta plan, ana konu, ön plan. Ana konu büyük, tanınır ve doğru oranlı olsun.
- Işık ve derinlik için gradyan, yumuşak gölge ve katman kullan. Renkler sınırlı ve uyumlu olsun.
- Yalnızca SVG şekilleri kullan; script, foreignObject, dış bağlantı ve image yok. İstenmedikçe yazı koyma.
- En çok ${kalite === 'yuksek' ? 220 : kalite === 'hizli' ? 70 : 130} şekil.${kaynak ? '\n- Ekteki görseli temel al, tarife göre değiştirerek yeniden çiz.' : ''}
Yalnızca <svg> ile başlayıp </svg> ile biten kodu yaz.`;
  const r = await Zeka.akis({ motor: 'claude', model: kalite === 'yuksek' ? 'dahi' : 'dengeli', signal, mesajlar: [{ role: 'user', content: kaynak ? [{ type: 'text', text: soru }, { type: 'image_url', image_url: { url: await blobData(await gorselKucult(kaynak, 1024)) } }] : soru }] }, { metin: (t) => { n += t.length; ilerle?.(`Claude çiziyor, ${Math.max(1, Math.round(n / 1000))} KB`); } });
  const s = r.metin.match(/<svg[\s\S]*<\/svg>/i)?.[0]; if (!s) throw new ZekaHata('sunucu', r.kesik ? 'Çizim çok ayrıntılı çıktı ve yarım kaldı. Daha yalın bir tarif dene.' : 'Çizim gelmedi, tekrar dene.');
  return { blob: await svgResim(s, w, h) };
};
