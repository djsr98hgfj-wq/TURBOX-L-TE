// ---------- Motorlar: gerçek yapay zeka servisleriyle konuşan katman ----------
// Hepsi tarayıcıdan doğrudan çağrılır; bu uygulamanın kendi sunucusu yoktur, anahtarlar yalnızca bu cihazda durur.
const HORDE_ANON = '0000000000';
const MOTOR = {
  claude: { ad: 'Claude', kisa: 'Bu sayfada anahtarsız çalışır. Araştırır, görsel okur, çizer.', anahtarsiz: true },
  puter: { ad: 'Puter', kisa: 'Ücretsiz hesapla giriş. Sohbet, görsel, video ve doğal ses.', anahtarsiz: true },
  gemini: { ad: 'Google Gemini', kisa: 'Ücretsiz anahtar. Çok zeki, Google aramalı, fotoğraf görür.', taban: 'https://generativelanguage.googleapis.com/v1beta/openai', al: 'https://aistudio.google.com/apikey', ornek: 'AIza…' },
  groq: { ad: 'Groq', kisa: 'Ücretsiz anahtar. Çok hızlı yanıt, konuşma tanıma.', taban: 'https://api.groq.com/openai/v1', al: 'https://console.groq.com/keys', ornek: 'gsk_…' },
  openrouter: { ad: 'OpenRouter', kisa: 'Tek anahtarla ücretsiz modeller.', taban: 'https://openrouter.ai/api/v1', al: 'https://openrouter.ai/keys', ornek: 'sk-or-…' },
  pollinations: { ad: 'Pollinations', kisa: 'Sohbet, görsel, video, ses ve müzik.', taban: 'https://gen.pollinations.ai/v1', al: 'https://enter.pollinations.ai/keys', ornek: 'sk_…' },
  ozel: { ad: 'Kendi sunucum', kisa: 'OpenAI uyumlu her adres: Ollama, LM Studio ve benzeri.', ornek: 'anahtar (gerekmeyebilir)' },
  hazir: { ad: 'Hazır mod', kisa: 'Anahtarsız ve hesapsız, hemen çalışır. Günde 100 yanıt, 45 saniyede bir görsel.', taban: 'https://text.pollinations.ai', uc: '/openai', anahtarsiz: true },
  horde: { ad: 'Topluluk ağı', kisa: 'Anahtarsız ve hesapsız. Gönüllü bilgisayarlarda çalışır: yavaştır.', taban: 'https://oai.aihorde.net/v1', anahtarsiz: true },
};
const MOTOR_SIRA = ['claude', 'puter', 'gemini', 'groq', 'openrouter', 'pollinations', 'ozel', 'hazir', 'horde'];

class ZekaHata extends Error { constructor(tur, m, durum) { super(m); this.tur = tur; this.durum = durum; }
  // Ekran görüntüsünden nedeni anlaşılsın diye hata kartında gösterilir
  get kod() { return [this.motor, this.ic || this.tur, this.durum].filter(Boolean).join('-'); } }
const HATA_YAZI = {
  anahtar: 'Anahtar geçersiz ya da yetkisiz. Ayarlar > Bağlantılar bölümünden kontrol et.',
  kota: 'Ücretsiz sınır doldu. Biraz bekle ya da başka bir motor bağla.',
  bakiye: 'Bu hesabın kredisi bu iş için yetmiyor. Başka bir motor bağlayabilir ya da ücretsiz seçeneği kullanabilirsin.',
  ag: 'Servise ulaşılamadı. İnternet bağlantını kontrol et.',
  model: 'Seçili model artık yok. Ayarlardan başka bir model seç.',
  sunucu: 'Servis şu an yanıt veremiyor. Birazdan tekrar dene.',
  bagsiz: 'Henüz bir yapay zeka bağlı değil.',
};
function hataYorumla(e) {
  if (e instanceof ZekaHata) return e;
  if (e && (e.name === 'AbortError' || e.code === 'aborted')) return new ZekaHata('iptal', 'Durduruldu');
  const ic0 = e && typeof e.error === 'object' && e.error ? e.error : e || {};
  const m = String(ic0.message || ic0.msg || (typeof e === 'string' ? e : '') || (typeof ic0.error === 'string' ? ic0.error : '') || 'Bilinmeyen hata');
  const k = String(ic0.code || ic0.error || ''); const d = +(ic0.status || ic0.durum || 0);
  if (/auth_window_closed|popup_blocked|unsupported_origin/.test(k)) return new ZekaHata('anahtar', k === 'popup_blocked' ? 'Tarayıcı giriş penceresini engelledi. Açılır pencerelere izin ver.' : k === 'unsupported_origin' ? 'Puter bu dosyada çalışmaz: sayfa bir web adresinden açılmalı.' : 'Giriş penceresi kapatıldı.');
  if (/insufficient_funds|usage.?limit/i.test(k + m) || d === 402) return new ZekaHata('bakiye', HATA_YAZI.bakiye, 402);
  if (e instanceof TypeError || /network_error|failed to fetch|load failed/i.test(k + m)) return new ZekaHata('ag', claudeModu() ? 'Bu sayfa dış sitelere çıkamıyor. Bu özellik indirdiğin index.html dosyasında çalışır.' : HATA_YAZI.ag);
  return durumHata(d, m);
}
function durumHata(d, m) {
  if (d === 401 || d === 403 || /api.?key.*(valid|invalid)|invalid.*api.?key/i.test(m)) return new ZekaHata('anahtar', HATA_YAZI.anahtar, d);
  if (d === 429 || /rate.?limit|quota|too many/i.test(m)) return new ZekaHata('kota', HATA_YAZI.kota, d);
  if (d === 402) return new ZekaHata('bakiye', HATA_YAZI.bakiye, d);
  if (d === 404 || /model.*(not found|does not exist|decommission)/i.test(m)) return new ZekaHata('model', HATA_YAZI.model, d);
  if (d >= 500) return new ZekaHata('sunucu', HATA_YAZI.sunucu, d);
  return new ZekaHata('istek', m.slice(0, 220), d);
}
async function yanitHata(r) {
  const ra = +(r.headers?.get('retry-after') || 0); let m = ''; try { const t = await r.text(); try { let j = JSON.parse(t); if (Array.isArray(j)) j = j[0]; m = j.error?.message || j.message || (typeof j.error === 'string' ? j.error : '') || t; } catch { m = t; } } catch { /* gövde yok */ }
  if (/free limit reached/i.test(m)) { const e = new ZekaHata('kota', ra > 120 ? `Bugünkü ücretsiz yanıt hakkın doldu, saat ${new Date(Date.now() + ra * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} gibi yenilenir. Beklemeden sürdürmek için ücretsiz bir anahtar bağla.` : HATA_YAZI.kota, r.status); e.bekle = ra || 60; return e; }
  return durumHata(r.status, String(m || r.statusText));
}
async function getir(u, o = {}, ms = 30000) {
  const k = new AbortController(); const z = setTimeout(() => k.abort(new ZekaHata('ag', 'Servis zamanında yanıt vermedi')), ms);
  const dis = o.signal; const f = () => k.abort(dis.reason); if (dis) { if (dis.aborted) f(); else dis.addEventListener('abort', f, { once: true }); }
  try { return await fetch(u, { ...o, signal: k.signal }); } catch (e) { if (dis && dis.aborted) throw new ZekaHata('iptal', 'Durduruldu'); throw hataYorumla(k.signal.aborted ? k.signal.reason : e); } finally { clearTimeout(z); if (dis) dis.removeEventListener('abort', f); }
}

// ---------- Puter ----------
const Puter = {
  soz: null,
  yukle() {
    if (YEREL) return Promise.reject(new ZekaHata('anahtar', 'Puter bu dosyada çalışmaz: sayfa bir web adresinden açılmalı.'));
    return (this.soz ||= new Promise((ok, no) => {
      if (window.puter) return ok(window.puter);
      const s = document.createElement('script'); s.src = 'https://js.puter.com/v2/';
      s.onload = () => (window.puter ? ok(window.puter) : no(new ZekaHata('ag', 'Puter yüklenemedi')));
      s.onerror = () => { this.soz = null; s.remove(); no(new ZekaHata('ag', 'Puter yüklenemedi. Reklam engelleyici varsa kapatıp dene.')); };
      document.head.append(s);
    }));
  },
  girisli() { try { return !!(window.puter && window.puter.auth.isSignedIn()); } catch { return false; } },
  async gir() {
    const p = await this.yukle();
    if (!this.girisli()) await p.auth.signIn({ attempt_temp_user_creation: true });
    LS.set('puter', true); Olay.emit('motor'); return true;
  },
  async cik() { try { window.puter && window.puter.auth.signOut(); } catch { /* yok say */ } LS.set('puter', false); Olay.emit('motor'); },
  async kalan() { try { const u = await window.puter.auth.getMonthlyUsage(); const a = u.allowanceInfo; return a && a.monthUsageAllowance ? sinir(a.remaining / a.monthUsageAllowance, 0, 1) : null; } catch { return null; } },
};

const anahtar = (id) => (id === 'horde' ? (A.anahtar.horde || HORDE_ANON) : (A.anahtar[id] || ''));
const taban = (id) => (id === 'ozel' ? (A.ozelTaban || '').replace(/\/+$/, '') : MOTOR[id].taban);
const hazirMi = (id) => (claudeModu() || id === 'claude' ? id === 'claude' && claudeModu() : id === 'puter' ? Puter.girisli() : id === 'ozel' ? !!A.ozelTaban : id === 'horde' ? !!A.hordeAcik : id === 'hazir' ? !!A.hazirAcik : !!anahtar(id));
const yalnizHazir = () => { const b = bagliMotorlar(); return b[0] === 'hazir'; };
const bagliMotorlar = () => MOTOR_SIRA.filter(hazirMi);
// Bağlı motorların hiçbiri yanıt veremezse topluluk ağı kendiliğinden devralır. Oraya ad ve hafıza gönderilmez
const yedekVar = () => A.yedekAg && !A.hordeAcik && !Kisit.ag && !claudeModu() && (A.kesintisiz || yalnizHazir()) && bagliMotorlar().length > 0;
const hazirDolu = () => yalnizHazir() && (soguma.get('hazir') || 0) > Date.now();
const HORDE_DEVIR = 'Topluluk ağı yanıtlıyor';

// ---------- Model listeleri ----------
const boyut = (id) => { const m = [...String(id).matchAll(/(?:^|[^\d.])(\d+(?:\.\d+)?)\s*b(?![a-z])/gi)].map((x) => +x[1]); return m.length ? Math.max(...m) : 0; };
const surum = (id) => parseFloat((String(id).match(/(\d+(?:\.\d+)?)/) || [])[1] || 0);
const Katalog = {
  c: {},
  async al(id, taze) {
    if (!taze && this.c[id]) return this.c[id];
    const o = LS.get('katalog.' + id); const omur = id === 'horde' ? 10 * 60e3 : 12 * 3600e3;
    if (!taze && o && Date.now() - o.ts < omur && o.l.length) return (this.c[id] = o.l);
    const l = await this.cek(id); this.c[id] = l; LS.set('katalog.' + id, { ts: Date.now(), l });
    if (id === 'horde') setTimeout(() => delete this.c.horde, 10 * 60e3);
    return l;
  },
  async cek(id) {
    if (id === 'claude') { await ClaudeKopru.bas(); const s = ClaudeKopru.sinir; return Object.entries(DUZEY).map(([k, [ad]]) => ({ id: k, ad: 'Claude, ' + ad.toLocaleLowerCase('tr'), gorur: !!s.images, arac: !!s.tools, baglam: 0 })); }
    if (id === 'puter') {
      const p = await Puter.yukle(); const l = await p.ai.listModels();
      return l.map((m) => ({ id: m.id, ad: m.name || m.id, saglayan: m.provider, takma: [m.puterId, ...(m.aliases || [])].filter(Boolean).slice(0, 8), gorur: m.modalities ? (m.modalities.input || []).includes('image') : true, arac: m.tool_call !== false, baglam: m.context || 0 }));
    }
    if (id === 'gemini') {
      const r = await getir('https://generativelanguage.googleapis.com/v1beta/models?pageSize=300', { headers: { 'x-goog-api-key': anahtar(id) } }); if (!r.ok) throw await yanitHata(r);
      return (await r.json()).models.map((m) => ({ id: m.name.replace('models/', ''), ad: m.displayName || m.name, gorur: !/gemma/i.test(m.name), arac: !/gemma/i.test(m.name), baglam: m.inputTokenLimit || 0, sohbet: (m.supportedGenerationMethods || []).includes('generateContent') && !/image|tts|embed|live|audio|robot|computer|omni|aqa|lyria|veo|transcribe|banana|decision/i.test(m.name), tts: /tts/i.test(m.name), gorselUretir: /image|banana/i.test(m.name) }));
    }
    if (id === 'pollinations') {
      const r = await getir('https://gen.pollinations.ai/text/models', { headers: { Authorization: 'Bearer ' + anahtar(id) } }); if (!r.ok) throw await yanitHata(r);
      const j = await r.json(); return (Array.isArray(j) ? j : j.data || []).map((m) => ({ id: m.id || m.name, ad: m.title || m.name || m.id, gorur: (m.input_modalities || []).includes('image'), arac: m.tools !== false, baglam: m.context_length || m.context_window || 0, ucretsiz: !m.paid_only }));
    }
    if (id === 'hazir') { const r = await getir(taban(id) + '/models'); if (!r.ok) throw await yanitHata(r); return (await r.json()).filter((m) => (m.tier || 'anonymous') === 'anonymous' && (m.output_modalities || ['text']).includes('text')).map((m) => ({ id: m.name, ad: m.description?.split(/[,(]/)[0].trim() || m.name, takma: m.aliases || [], gorur: !!m.vision, arac: m.tools !== false, dusunur: false, baglam: 0 })); }
    const h = {}; if (anahtar(id)) h.Authorization = 'Bearer ' + anahtar(id);
    const r = await getir(taban(id) + '/models', { headers: h }); if (!r.ok) throw await yanitHata(r);
    const j = await r.json();
    return (j.data || j.models || []).map((m) => ({ id: m.id || m.name, ad: m.name || m.id, gorur: (m.architecture?.input_modalities || []).includes('image') || /vision|scout|maverick|-vl|llava/i.test(m.id || ''), arac: m.supported_parameters ? m.supported_parameters.includes('tools') : id !== 'horde', dusunur: m.supported_parameters ? m.supported_parameters.some((x) => /reasoning/.test(x)) : undefined, baglam: m.context_length || m.context_window || 0, ucretsiz: /:free$/.test(m.id || '') || (m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0), isci: m.x_horde?.workers || 0, sira: m.x_horde?.queued || 0, enCok: m.top_provider?.max_completion_tokens || 0, ts: m.created || 0 }));
  },
  async bul(id, ad) { const l = await this.al(id).catch(() => []); return l.find((m) => m.id === ad || (m.takma || []).includes(ad)); },
};

// Düzeye göre en iyi modeller. Liste canlı çekildiği için yeni çıkan modeller kendiliğinden seçilir
async function adaylar(id, duzey) {
  if (id === 'claude') return [duzey in DUZEY ? duzey : 'dengeli'];
  const secili = A.model[id]; const l = await Katalog.al(id).catch((e) => { if (e.tur === 'anahtar') throw e; return []; });
  if (secili && (!l.length || l.some((m) => m.id === secili))) return [secili];
  const sohbet = l.filter((m) => m.sohbet !== false && !/whisper|tts|guard|embed|moderat|rerank|orpheus|allam|decision|safeguard|midijourney/i.test(m.id));
  const varsa = (...a) => a.filter((x) => !l.length || l.some((m) => m.id === x || (m.takma || []).includes(x)));
  if (id === 'puter') {
    const sonnet = l.filter((m) => /^claude-sonnet-[\d-]+$/.test(m.id)).sort((a, b) => surum(b.id.replace('claude-sonnet-', '').replace('-', '.')) - surum(a.id.replace('claude-sonnet-', '').replace('-', '.')))[0];
    const s = { hizli: varsa('openai/gpt-5.4-nano', 'gemini-3.5-flash-lite'), dengeli: varsa('openai/gpt-6-luna', 'openai/gpt-5.4-nano'), dahi: [...(sonnet ? [sonnet.id] : []), ...varsa('openai/gpt-6.1-sol', 'openai/gpt-6-luna')] }[duzey];
    return s.length ? s : ['openai/gpt-5.4-nano'];
  }
  if (id === 'gemini') {
    const f = sohbet.filter((m) => /^gemini-[\d.]+-flash/.test(m.id)).sort((a, b) => surum(b.id) - surum(a.id) || a.id.length - b.id.length);
    const hafif = f.filter((m) => /lite/.test(m.id)).map((m) => m.id), tam = f.filter((m) => !/lite/.test(m.id)).map((m) => m.id);
    const s = duzey === 'hizli' ? [...hafif.slice(0, 2), ...tam.slice(0, 1)] : [...tam.slice(0, 2), ...hafif.slice(0, 1)];
    return s.length ? s : ['gemini-flash-latest'];
  }
  if (id === 'pollinations') { const s = varsa(...{ hizli: ['openai/gpt-5.4-nano'], dengeli: ['openai/gpt-5.4-mini', 'openai/gpt-5.4-nano'], dahi: ['openai/gpt-6-luna', 'openai/gpt-5.4-mini', 'openai/gpt-5.4-nano'] }[duzey]); return s.length ? s : ['openai/gpt-5.4-nano']; }
  if (id === 'hazir') return l.length ? l.slice(0, 2).map((m) => m.id) : ['openai'];
  const puan = (m) => {
    let p = Math.min(90, Math.log2((boyut(m.id) || 12) + 1) * 11);
    if (/gpt-oss-120|kimi|deepseek-v|qwen3(\.\d)?-(235|480|next)|glm-[45]|maverick|nemotron.*(super|ultra)/i.test(m.id)) p = Math.max(p, 88);
    if (/(^|[/-])(qwen|llama|gemma|mistral|mixtral|gpt|glm|deepseek|kimi|nemotron)/i.test(m.id)) p += 8;
    if (/compound|roleplay|rp|erotic|nsfw|uncensored|abliterat|heretic|lewd|base$/i.test(m.id)) p -= 40;
    if (m.arac) p += 10;
    if (id === 'horde') p += Math.min(24, m.isci * 6) - Math.min(20, m.sira / 2000);
    if (duzey === 'hizli') p = 100 - Math.abs((boyut(m.id) || 20) - 20) / 2 + (m.arac ? 10 : 0) + (id === 'horde' ? m.isci * 5 : 0);
    return p;
  };
  const u = id === 'openrouter' ? sohbet.filter((m) => m.ucretsiz) : sohbet;
  const s = [...u].sort((a, b) => puan(b) - puan(a)).map((m) => m.id).slice(0, id === 'horde' ? 5 : 4);
  if (s.length) return s;
  return { groq: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile'], openrouter: ['openrouter/free'] }[id] || [];
}

// ---------- Akış okuyucu ----------
async function* olaylar(r) {
  const o = r.body.getReader(), d = new TextDecoder(); let b = '';
  try {
    for (;;) {
      const { value, done } = await o.read(); if (done) break;
      b += d.decode(value, { stream: true }); let i;
      while ((i = b.search(/\r?\n/)) >= 0) { const s = b.slice(0, i); b = b.slice(i).replace(/^\r?\n/, ''); if (s.startsWith('data:')) { const v = s.slice(5).trim(); if (v === '[DONE]') return; if (v) try { yield JSON.parse(v); } catch { /* yarım satır */ } } }
    }
    if (b.startsWith('data:')) { const v = b.slice(5).trim(); if (v && v !== '[DONE]') try { yield JSON.parse(v); } catch { /* yarım satır */ } }
  } finally { o.cancel().catch(() => {}); }
}
const metinAl = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (typeof x === 'string' ? x : x.text || '')).join('') : '');

const soguma = new Map(); const kirpma = LS.get('kirpma', {});
async function puterCagri(model, ist, cb) {
  const p = await Puter.yukle(); const o = { model, stream: true, signal: ist.signal, normalize: true };
  if (ist.araclar?.length) o.tools = ist.araclar;
  if (ist.caba) o.reasoning_effort = ist.caba;
  if (ist.sicaklik != null) o.temperature = ist.sicaklik;
  if (ist.enCok) o.max_tokens = ist.enCok;
  const s = { metin: '', dusunce: '', cagrilar: [] };
  const r = await p.ai.chat(ist.mesajlar, o);
  if (!r || typeof r[Symbol.asyncIterator] !== 'function') { s.metin = metinAl(r?.message?.content); s.cagrilar = r?.message?.tool_calls || []; if (s.metin) cb.metin?.(s.metin); return s; }
  for await (const k of r) {
    if (ist.signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu');
    if (k.type === 'error') throw hataYorumla(k);
    if (k.type === 'reasoning' && k.reasoning) { s.dusunce += k.reasoning; cb.dusunce?.(k.reasoning); }
    else if (k.type === 'tool_use') s.cagrilar.push({ id: k.id, type: 'function', function: { name: k.name, arguments: typeof k.input === 'string' ? k.input : JSON.stringify(k.input || {}) }, ...(k.extra_content ? { extra_content: k.extra_content } : {}) });
    else if (k.text) { s.metin += k.text; cb.metin?.(k.text); }
  }
  return s;
}
async function oaiCagri(id, model, ist, cb) {
  const h = { 'Content-Type': 'application/json' }; if (anahtar(id)) h.Authorization = 'Bearer ' + anahtar(id);
  const bilgi = await Katalog.bul(id, model); const imza = id + '|' + model;
  const mesajlar = ist.mesajlar.map((m) => (Array.isArray(m.content) && bilgi && bilgi.gorur === false ? { ...m, content: metinAl(m.content) + '\n[Kullanıcı bir görsel ekledi ama bu model görsel göremiyor. Bunu kısaca söyle.]' } : m));
  for (let kademe = kirpma[imza] || 0; ; kademe++) {
    const g = { model, messages: mesajlar, stream: true };
    if (id === 'horde') { delete g.model; const l = await adaylar('horde', ist.duzey || 'dengeli'); if (A.model.horde) g.model = model; else g.models = l.slice(0, 5); g.max_tokens = Math.min(ist.enCok || 1024, bilgi?.enCok || 1024); }
    else if (ist.enCok) g.max_tokens = ist.enCok;
    if (kademe < 1) { if (ist.sicaklik != null) g.temperature = ist.sicaklik; if (ist.caba && id !== 'horde' && bilgi?.dusunur !== false && (id !== 'groq' || /gpt-oss|qwen/.test(model))) g.reasoning_effort = ist.caba; }
    if (kademe < 2 && ist.araclar?.length && !(bilgi && bilgi.arac === false)) g.tools = ist.araclar;
    const r = await getir(taban(id) + (MOTOR[id].uc || '/chat/completions'), { method: 'POST', headers: h, body: JSON.stringify(g), signal: ist.signal }, id === 'horde' ? 240000 : 90000);
    if (!r.ok) { const e = await yanitHata(r); if ((e.tur === 'istek' || r.status === 422) && kademe < 2) { kirpma[imza] = kademe + 1; continue; } if (e.tur === 'istek') delete kirpma[imza]; throw e; }
    if (kademe) LS.set('kirpma', kirpma);
    const s = { metin: '', dusunce: '', cagrilar: [] };
    if (!/event-stream/.test(r.headers.get('content-type') || '')) { const m = (await r.json()).choices?.[0]?.message || {}; s.metin = metinAl(m.content); s.dusunce = m.reasoning || ''; s.cagrilar = m.tool_calls || []; if (s.metin) cb.metin?.(s.metin); return s; }
    const iptal = () => r.body.cancel?.().catch(() => {});
    ist.signal?.addEventListener('abort', iptal, { once: true });
    for await (const j of olaylar(r)) {
      if (ist.signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu');
      if (j.error) throw durumHata(+j.error.code || +j.error.status || 500, String(j.error.message || 'Servis hatası'));
      if (j.choices?.[0]?.finish_reason === 'length') s.kesik = true;
      const d = j.choices?.[0]?.delta; if (!d) continue;
      const du = d.reasoning_content || (typeof d.reasoning === 'string' ? d.reasoning : ''); if (du) { s.dusunce += du; cb.dusunce?.(du); }
      const t = metinAl(d.content); if (t) { s.metin += t; cb.metin?.(t); }
      for (const [n, c] of (d.tool_calls || []).entries()) {
        const i = c.index ?? (c.id ? s.cagrilar.length : n); const x = (s.cagrilar[i] ||= { id: c.id || 'c' + uid(), type: 'function', function: { name: '', arguments: '' } });
        if (c.id) x.id = c.id; if (c.function?.name && !x.function.name.endsWith(c.function.name)) x.function.name += c.function.name; if (c.function?.arguments) x.function.arguments += c.function.arguments; if (c.extra_content) x.extra_content = c.extra_content;
      }
    }
    if (ist.signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu');
    s.cagrilar = s.cagrilar.filter(Boolean);
    return s;
  }
}

const Zeka = {
  son: null,
  async yollar({ duzey = A.duzey, motor, model, gorsel } = {}) {
    await ClaudeKopru.bas();
    if (motor && model) return [{ motor, model }];
    if (!motor && hazirDolu() && yedekVar()) motor = 'horde';
    let m = bagliMotorlar(); if (!m.length) throw new ZekaHata('bagsiz', HATA_YAZI.bagsiz);
    const ilk = motor || (A.motor !== 'oto' && m.includes(A.motor) ? A.motor : null);
    if (ilk) m = A.kesintisiz && !motor ? [ilk, ...m.filter((x) => x !== ilk)] : [ilk];
    const y = []; let hata;
    for (const id of m) {
      try {
        let l = await adaylar(id, duzey);
        if (gorsel) { const b = await Promise.all(l.map((x) => Katalog.bul(id, x))); const g = l.filter((_, i) => !b[i] || b[i].gorur !== false); if (g.length) l = g; else { const k = (await Katalog.al(id).catch(() => [])).filter((x) => x.gorur && x.sohbet !== false && (id !== 'openrouter' || x.ucretsiz)); l = k.slice(0, 2).map((x) => x.id); if (!l.length) l = (await adaylar(id, duzey)).slice(0, 1); } }
        y.push(...(id === 'horde' ? l.slice(0, 1) : l).map((x) => ({ motor: id, model: x })));
      } catch (e) { hata = e; }
    }
    if (!y.length) throw hata || new ZekaHata('model', HATA_YAZI.model);
    const t = Date.now(); const sicak = y.filter((x) => (soguma.get(x.motor + '|' + x.model) || 0) < t && (soguma.get(x.motor) || 0) < t);
    return sicak.length ? sicak : y;
  },
  // Yanıt gelene kadar sıradaki modeli ya da motoru dener
  async akis(ist, cb = {}) {
    const yol = await this.yollar(ist); let son;
    for (const [i, y] of yol.entries()) {
      let geldi = false; const c = { metin: (t) => { geldi = true; cb.metin?.(t); }, dusunce: cb.dusunce };
      cb.yol?.(y, i);
      try {
        const s = y.motor === 'claude' ? await claudeCagri(y.model, ist, { ...c, sil: () => { geldi = false; cb.sil?.(); } }) : y.motor === 'puter' ? await puterCagri(y.model, ist, c) : await oaiCagri(y.motor, y.model, ist, c);
        if (!s.metin.trim() && !s.cagrilar.length) throw new ZekaHata('sunucu', 'Model boş yanıt verdi.');
        this.son = y; Istat.ekle('yanit'); return { ...s, ...y };
      } catch (h) {
        const e = hataYorumla(h); if (e.tur === 'iptal') throw e; son = e; e.motor = y.motor;
        const k = y.motor + '|' + y.model, t = Date.now();
        if (e.tur === 'kota') soguma.set(e.bekle > 120 ? y.motor : k, t + (e.bekle || 60) * 1000); else if (e.tur === 'model') { soguma.set(k, t + 3600e3); delete Katalog.c[y.motor]; LS.del('katalog.' + y.motor); } else if (e.tur === 'bakiye') soguma.set(k, t + 600e3); else if (e.tur === 'anahtar') soguma.set(y.motor, t + 30e3); else if (e.tur === 'sunucu') soguma.set(k, t + 20e3);
        console.warn('Motor hatası', k, e.tur, e.message);
        if (geldi) { e.yarim = true; throw e; }
        if (i < yol.length - 1) cb.gecis?.(y, yol[i + 1], e);
      }
    }
    if (ist.yedek !== false && !ist.motor && yol[0].motor !== 'horde' && yedekVar()) try { return await this.akis({ ...ist, motor: 'horde', araclar: undefined }, cb); } catch (h) { if (h.tur === 'iptal' || h.yarim) throw h; }
    throw son;
  },
  async sor(soru, { sistem, duzey = 'hizli', signal, enCok, sicaklik, json, gorseller, caba, motor, model, ufak } = {}) {
    const ic1 = gorseller?.length ? [{ type: 'text', text: soru }, ...gorseller.map((u) => ({ type: 'image_url', image_url: { url: u } }))] : soru;
    const r = await this.akis({ mesajlar: [...(sistem ? [{ role: 'system', content: sistem }] : []), { role: 'user', content: ic1 }], duzey, signal, enCok, sicaklik, caba, motor, model, ufak, gorsel: !!gorseller?.length });
    const t = dusunceAyir(r.metin).metin;
    if (!json) return t;
    const j = jsonBul(t); if (j) return j;
    return jsonBul(dusunceAyir((await this.akis({ mesajlar: [{ role: 'user', content: `Aşağıdaki metni geçerli JSON'a çevir. Yalnızca JSON yaz.\n\n${t}` }], duzey: 'hizli', signal })).metin).metin);
  },
};
// Açık modeller düşüncesini <think> içinde yazar: yanıttan ayır
function dusunceAyir(t) { let d = ''; const m = String(t || '').replace(/<(think|thinking|thought)>([\s\S]*?)(<\/\1>|$)/gi, (_, a, x) => { d += x; return ''; }); return { metin: m.replace(/^\s+/, ''), dusunce: d.trim() }; }

const Istat = { v: LS.get('istat', {}), ekle(k, n = 1) { this.v[k] = (this.v[k] || 0) + n; const g = new Date().toLocaleDateString('sv'); if (this.v.gun !== g) { this.v.seri = this.v.gun === new Date(Date.now() - 864e5).toLocaleDateString('sv') ? (this.v.seri || 0) + 1 : 1; this.v.gun = g; } LS.set('istat', this.v); } };

// ---------- Web araması: önce motorun kendi araması, yanında her zaman açık kaynaklar ----------
const baglantilar = (t) => { const k = new Map(); for (const m of String(t).matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"')\]]+)/g)) { const u = m[2] || m[3]; if (!k.has(u)) k.set(u, { baslik: m[1] || new URL(u).hostname.replace(/^www\./, ''), url: u }); } return [...k.values()]; };
const MotorArama = {
  async gemini(s, signal) {
    const m = (await adaylar('gemini', 'dengeli').catch(() => ['gemini-flash-latest'])).find((x) => !/lite/.test(x)) || 'gemini-flash-latest';
    const r = await getir(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': anahtar('gemini') }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `Web'de ara ve bulduğun güncel bilgileri sayı, tarih ve adlarla özetle: ${s}` }] }], tools: [{ google_search: {} }] }) }, 45000);
    if (!r.ok) throw await yanitHata(r); const c = (await r.json()).candidates?.[0];
    return { metin: (c?.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || '').join(''), kaynaklar: (c?.groundingMetadata?.groundingChunks || []).filter((x) => x.web).map((x) => ({ baslik: x.web.title, url: x.web.uri })) };
  },
  async puter(s) {
    const p = await Puter.yukle(); const r = await p.ai.chat([{ role: 'user', content: `Search the web and report the current facts with numbers, dates and names, citing links: ${s}` }], { model: 'openai/gpt-6-luna', tools: [{ type: 'web_search' }], normalize: true });
    const c = r?.message?.content; const t = metinAl(c); const a = [...(r?.message?.annotations || []), ...(Array.isArray(c) ? c.flatMap((x) => x.annotations || []) : [])].map((x) => x.url_citation || x).filter((x) => x.url).map((x) => ({ baslik: x.title || x.url, url: x.url }));
    return { metin: t, kaynaklar: a.length ? a : baglantilar(t) };
  },
  async groq(s, signal) {
    const r = await getir(taban('groq') + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + anahtar('groq') }, body: JSON.stringify({ model: 'groq/compound-mini', messages: [{ role: 'user', content: `Search the web and report the current facts with numbers, dates and names: ${s}` }] }) }, 45000);
    if (!r.ok) throw await yanitHata(r); const m = (await r.json()).choices?.[0]?.message || {};
    const k = (m.executed_tools || []).flatMap((x) => x.search_results?.results || []).map((x) => ({ baslik: x.title, url: x.url, alinti: String(x.content || '').slice(0, 500) }));
    return { metin: metinAl(m.content), kaynaklar: k.length ? k : baglantilar(m.content) };
  },
  async pollinations(s, signal) {
    const r = await getir(taban('pollinations') + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + anahtar('pollinations') }, body: JSON.stringify({ model: 'google/gemini-2.5-flash-lite:search', messages: [{ role: 'user', content: `Search the web and report the current facts with numbers, dates, names and source links: ${s}` }] }) }, 45000);
    if (!r.ok) throw await yanitHata(r); const j = await r.json(); const t = metinAl(j.choices?.[0]?.message?.content);
    return { metin: t, kaynaklar: (j.citations || []).map((u) => (typeof u === 'string' ? { baslik: u, url: u } : { baslik: u.title || u.url, url: u.url })).concat(baglantilar(t)) };
  },
};

// ---------- Görsel üretimi ----------
const ORAN = { '1:1': [1024, 1024], '16:9': [1344, 768], '9:16': [768, 1344], '4:3': [1152, 896], '3:4': [896, 1152], '21:9': [1536, 640] };
const indirBlob = async (u, h) => { const r = await getir(u, h ? { headers: h } : {}, 120000); if (!r.ok) throw await yanitHata(r); return r.blob(); };
async function ogeyiSakla(kaynak) { const u = String(kaynak?.src || kaynak); if (u.startsWith('data:')) return { blob: dataBlob(u) }; try { return { blob: await indirBlob(u) }; } catch { return { uzak: u }; } }
let hazirSira = Promise.resolve();
const GorselMotor = {
  async puter({ istem, oran, kaynak, kalite }) {
    const p = await Puter.yukle(); const [w, h] = oran.split(':').map(Number); const o = { prompt: istem, ratio: { w, h } };
    if (kaynak) { o.input_image = kaynak; o.model = 'gpt-image-2.6-flare'; } else if (kalite === 'hizli') { o.model = '@cf/black-forest-labs/flux-1-schnell'; o.provider = 'cloudflare'; } else if (kalite === 'yuksek') { o.model = 'gemini-nano-banana-3'; o.quality = '2K'; } else { o.model = 'gpt-image-2.6-flare'; o.quality = 'low'; }
    return ogeyiSakla(await p.ai.txt2img(o));
  },
  async pollinations({ istem, oran, kaynak, kalite, signal }) {
    const [w, h] = ORAN[oran]; const yetki = { Authorization: 'Bearer ' + anahtar('pollinations') };
    if (kaynak) { const f = new FormData(); f.append('image', kaynak, 'girdi.jpg'); f.append('prompt', istem); f.append('model', 'black-forest-labs/flux.2-klein-4b'); f.append('size', `${w}x${h}`); const r = await getir(taban('pollinations') + '/images/edits', { method: 'POST', headers: yetki, body: f, signal }, 180000); if (!r.ok) throw await yanitHata(r); const d = (await r.json()).data?.[0] || {}; return d.b64_json ? { blob: dataBlob('data:image/png;base64,' + d.b64_json) } : ogeyiSakla(d.url); }
    const m = kalite === 'yuksek' ? 'openai/gpt-image-2.6-flare' : 'black-forest-labs/flux.1-schnell';
    const r = await getir(`https://gen.pollinations.ai/image/${encodeURIComponent(istem.slice(0, 1500))}?model=${encodeURIComponent(m)}&width=${w}&height=${h}&seed=${Math.floor(Math.random() * 1e9)}`, { headers: yetki, signal }, 180000);
    if (!r.ok) throw await yanitHata(r); return { blob: await r.blob() };
  },
  async gemini({ istem, oran, kaynak, signal }) {
    const l = (await Katalog.al('gemini')).filter((m) => m.gorselUretir).map((m) => m.id); const m = l.find((x) => /flash.*image/.test(x)) || l[0]; if (!m) throw new ZekaHata('model', 'Gemini görsel modeli bulunamadı');
    const parts = [{ text: istem }]; if (kaynak) parts.push({ inline_data: { mime_type: kaynak.type || 'image/jpeg', data: (await blobData(kaynak)).split(',')[1] } });
    const r = await getir(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': anahtar('gemini') }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: oran } } }) }, 120000);
    if (!r.ok) throw await yanitHata(r); const d = ((await r.json()).candidates?.[0]?.content?.parts || []).map((x) => x.inlineData || x.inline_data).find(Boolean); if (!d) throw new ZekaHata('istek', 'Görsel gelmedi, tarifi değiştir.');
    return { blob: dataBlob(`data:${d.mimeType || d.mime_type};base64,${d.data}`) };
  },
  // Anahtarsız uç: ağ başına 45 saniyede bir görsel. İstekler sıraya girer, süre dolunca kendiliğinden sürer
  hazir({ istem, oran, signal, ilerle }) {
    const [w, h] = ORAN[oran]; const is = async () => {
      for (let n = 0; ; n++) {
        if (signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu');
        const r = await getir(`https://image.pollinations.ai/prompt/${encodeURIComponent(istem.slice(0, 1200))}?width=${w}&height=${h}&seed=${Math.floor(Math.random() * 1e9)}&safe=true&private=true`, { signal }, 120000);
        if (r.ok) { if (!/^image\//.test(r.headers.get('content-type') || '')) throw new ZekaHata('sunucu', 'Görsel gelmedi.'); return { blob: await r.blob() }; }
        const e = await yanitHata(r); if (!(e.bekle <= 120) || n > 7) throw e;
        for (let s = Math.ceil(e.bekle) + 1; s > 0; s--) { ilerle?.(`Ücretsiz sırada, ${s} sn`); await bekle(1000); if (signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu'); }
      }
    };
    const s = hazirSira.then(is, is); hazirSira = s.catch(() => {}); return s;
  },
  async horde({ istem, oran, kaynak, signal, ilerle }) {
    // Hesapsız kullanımda 576x576 piksel alanı her zaman açık
    const [w0, h0] = ORAN[oran]; const o = Math.sqrt((576 * 576) / (w0 * h0)); const y = (n) => Math.max(256, Math.floor((n * o) / 64) * 64);
    const h = { 'Content-Type': 'application/json', apikey: anahtar('horde'), 'Client-Agent': 'web-istemci:1.0:yok' }; const U = 'https://aihorde.net/api/v2/generate/';
    const g = { prompt: istem.slice(0, 900) + ' ### blurry, low quality, deformed, watermark, text', params: { width: y(w0), height: y(h0), steps: 24, cfg_scale: 6, sampler_name: 'k_euler_a', karras: true, n: 1 }, nsfw: false, censor_nsfw: true, r2: false, slow_workers: true };
    if (kaynak) { g.source_image = (await blobData(await gorselKucult(kaynak, 576))).split(',')[1]; g.source_processing = 'img2img'; g.params.denoising_strength = 0.62; }
    let r = await getir(U + 'async', { method: 'POST', headers: h, body: JSON.stringify(g), signal }); if (!r.ok) throw await yanitHata(r);
    const { id } = await r.json(); const bas = Date.now();
    try {
      for (;;) {
        await bekle(3000); if (signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu');
        const k = await (await getir(U + 'check/' + id, { signal })).json();
        if (k.faulted) throw new ZekaHata('sunucu', 'Topluluk ağı bu görseli üretemedi.');
        if (k.is_possible === false) throw new ZekaHata('sunucu', 'Topluluk ağında şu an uygun bilgisayar yok.');
        ilerle?.(k.processing ? 'Çiziliyor' : k.queue_position ? `Sırada ${k.queue_position}. sıradasın, yaklaşık ${Math.max(1, Math.round((k.wait_time || 30) / 60))} dk` : 'Hazırlanıyor');
        if (k.done) break; if (Date.now() - bas > 540000) throw new ZekaHata('sunucu', 'Topluluk ağı çok yoğun. Sonra tekrar dene.');
      }
      const s = (await (await getir(U + 'status/' + id, { signal })).json()).generations?.[0]; if (!s) throw new ZekaHata('sunucu', 'Görsel gelmedi.'); if (s.censored) throw new ZekaHata('istek', 'Güvenlik süzgeci bu görseli engelledi. Tarifi değiştir.');
      return /^https?:/.test(s.img) ? ogeyiSakla(s.img) : { blob: dataBlob('data:image/webp;base64,' + s.img) };
    } catch (e) { fetch(U + 'status/' + id, { method: 'DELETE', headers: { apikey: h.apikey } }).catch(() => {}); throw e; }
  },
};
const VideoMotor = {
  async puter({ istem, oran, sure, kaynak, kalite }) {
    const p = await Puter.yukle(); const [w, h] = oran.split(':').map(Number);
    const o = kalite === 'yuksek' && !kaynak ? { prompt: istem, model: 'togetherai:google/veo-3.1-lite', seconds: [4, 6, 8].reduce((a, b) => (Math.abs(b - sure) < Math.abs(a - sure) ? b : a)) } : { prompt: istem, model: 'seedance-2-0-mini', seconds: sinir(sure, 4, 15), size: kalite === 'hizli' ? '480p' : '720p', width: w * 80, height: h * 80, generate_audio: true };
    if (kaynak) o.input_reference = kaynak;
    return ogeyiSakla(await p.ai.txt2vid(o));
  },
  async pollinations({ istem, oran, sure, kaynak, kalite, signal, ilerle }) {
    const y = { Authorization: 'Bearer ' + anahtar('pollinations') }; const q = new URLSearchParams({ model: kalite === 'yuksek' ? 'google/veo-3.1-fast' : 'bytedance/seedance-2.0-mini', duration: sure, aspectRatio: oran });
    if (kaynak) { const f = new FormData(); f.append('file', kaynak, 'kare.jpg'); const u = await getir('https://media.pollinations.ai/upload', { method: 'POST', headers: y, body: f, signal }); if (!u.ok) throw await yanitHata(u); const j = await u.json(); q.set('image', j.url || 'https://media.pollinations.ai/' + j.id); }
    let r = await getir(`https://gen.pollinations.ai/video/${encodeURIComponent(istem.slice(0, 1500))}?${q}`, { headers: { ...y, Prefer: 'respond-async' }, signal }, 600000); if (!r.ok) throw await yanitHata(r);
    if (/^video\//.test(r.headers.get('content-type') || '')) return { blob: await r.blob() };
    const { id } = await r.json(); const bas = Date.now();
    for (;;) { await bekle(5000); if (signal?.aborted) throw new ZekaHata('iptal', 'Durduruldu'); const s = await (await getir('https://gen.pollinations.ai/v1/jobs/' + id, { headers: y, signal })).json(); if (s.status === 'succeeded') break; if (s.status === 'failed') throw new ZekaHata('sunucu', s.error?.message || 'Video üretilemedi.'); ilerle?.(`Üretiliyor, ${Math.round((Date.now() - bas) / 1000)} sn`); if (Date.now() - bas > 900000) throw new ZekaHata('sunucu', 'Video çok uzun sürdü.'); }
    r = await getir(`https://gen.pollinations.ai/v1/jobs/${id}/result`, { headers: y, signal }, 180000); if (!r.ok) throw await yanitHata(r); return { blob: await r.blob() };
  },
};
async function medyaUret(tur, ist) {
  await ClaudeKopru.bas();
  const M = tur === 'video' ? VideoMotor : GorselMotor; const sec1 = tur === 'video' ? A.videoMotor : A.gorselMotor;
  const sira = tur === 'video' ? ['puter', 'pollinations'] : claudeModu() ? ['claude'] : ['puter', 'pollinations', 'gemini', 'hazir', 'horde'];
  let l = sira.filter((id) => (id === 'horde' ? A.hordeAcik || !ist.kaynak : hazirMi(id) && !(id === 'hazir' && ist.kaynak)) && (soguma.get(tur + id) || 0) < Date.now());
  if (!claudeModu() && sec1 !== 'oto' && M[sec1] && (sec1 === 'horde' || hazirMi(sec1)) && !(sec1 === 'hazir' && ist.kaynak)) l = [sec1, ...(A.kesintisiz ? l.filter((x) => x !== sec1) : [])];
  if (!l.length) throw new ZekaHata('bagsiz', tur === 'video' ? claudeModu() ? 'Yapay zeka videosu bu sayfada yok. Film sekmesi burada da çalışır.' : 'Yapay zeka videosu için Puter ya da Pollinations bağlanmalı. Film yapımcısı ise bağlantısız da çalışır.' : HATA_YAZI.bagsiz);
  let son;
  for (const id of l) {
    ist.ilerle?.(`${MOTOR[id].ad} ile hazırlanıyor`);
    try { const r = await M[id](ist); Istat.ekle(tur); return { ...r, motor: id }; } catch (h) { const e = hataYorumla(h); if (e.tur === 'iptal') throw e; console.warn(tur, id, e.tur, e.message); son = e; if (/bakiye|kota|anahtar/.test(e.tur)) soguma.set(tur + id, Date.now() + 300e3); if (e.tur === 'istek' && /güvenlik|safety|moderat|policy/i.test(e.message)) throw e; }
  }
  throw son;
}
