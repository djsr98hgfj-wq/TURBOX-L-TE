// ---------- Ses: dinleme, konuşma ve tam ekran sesli sohbet ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const BULUT_SES = {
  puter: { ad: 'Puter doğal sesler', sesler: [['openai:coral', 'Coral, sıcak'], ['openai:marin', 'Marin, net'], ['openai:cedar', 'Cedar, tok'], ['openai:sage', 'Sage, sakin'], ['openai:nova', 'Nova, canlı'], ['openai:onyx', 'Onyx, kalın'], ['gemini:Kore', 'Kore, güçlü'], ['gemini:Puck', 'Puck, neşeli'], ['gemini:Charon', 'Charon, anlatıcı'], ['gemini:Aoede', 'Aoede, yumuşak'], ['elevenlabs:', 'ElevenLabs çok dilli']] },
  gemini: { ad: 'Gemini doğal sesler', sesler: [['Kore', 'Kore, güçlü'], ['Aoede', 'Aoede, yumuşak'], ['Puck', 'Puck, neşeli'], ['Charon', 'Charon, anlatıcı'], ['Leda', 'Leda, genç'], ['Orus', 'Orus, tok'], ['Zephyr', 'Zephyr, parlak'], ['Fenrir', 'Fenrir, heyecanlı']] },
  pollinations: { ad: 'Pollinations sesleri', sesler: [['nova', 'Nova'], ['coral', 'Coral'], ['alloy', 'Alloy'], ['onyx', 'Onyx'], ['shimmer', 'Shimmer'], ['sage', 'Sage']] },
};
const Konus = {
  kuyruk: [], calisiyor: false, no: 0, oge: null, an: null, bitince: null, bulutHata: 0,
  kaynak() { if (A.sesKaynak !== 'oto' && (A.sesKaynak === 'cihaz' || hazirMi(A.sesKaynak))) return A.sesKaynak; return 'cihaz'; },
  sesler() { try { return speechSynthesis.getVoices(); } catch { return []; } },
  cihazSes() { const l = this.sesler(); const sec1 = l.find((v) => v.voiceURI === A.sesAd); if (sec1) return sec1; const d = A.dinlemeDil.slice(0, 2); const u = l.filter((v) => v.lang.toLowerCase().startsWith(d)); return u.find((v) => /natural|neural|online|premium|enhanced|google/i.test(v.name)) || u[0]; },
  // iPhone sesi yalnızca dokunuşla açar: sesli moda girerken bir kez çağrılır
  hazirla() { Ses.ctx(); if (!this.oge) { this.oge = new Audio(); this.oge.setAttribute('playsinline', ''); } this.oge.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; this.oge.play().catch(() => {}); try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { /* yok say */ } },
  parcala(t) { const p = []; let b = ''; for (const c of t.replace(/([.!?…:;])\s+|\n+/g, (_, x) => (x || '') + '\u0001').split('\u0001')) { if ((b + ' ' + c).length > 220 && b) { p.push(b); b = ''; } b = (b + ' ' + c).trim(); while (b.length > 260) { const i = b.lastIndexOf(' ', 250); p.push(b.slice(0, i > 40 ? i : 250)); b = b.slice(i > 40 ? i : 250).trim(); } } if (b) p.push(b); return p.filter((x) => /[\p{L}\p{N}]/u.test(x)); },
  ekle(t) { const n = this.no; for (const x of this.parcala(duzMetin(t))) { const o = { t: x }; if (this.kaynak() !== 'cihaz') { o.b = this.bulut(x); o.b.catch(() => {}); } this.kuyruk.push(o); } if (n === this.no) this.sur(); },
  soyle(t, bitince) { this.sus(); this.bitince = bitince; this.ekle(t); if (!this.kuyruk.length && !this.calisiyor) bitince?.(); },
  sus() { this.no++; this.kuyruk = []; this.calisiyor = false; this.bitince = null; try { speechSynthesis.cancel(); } catch { /* yok say */ } if (this.oge) this.oge.pause(); if (this.an) { this.an(); this.an = null; } Kure.ses = 0; Olay.emit('konus', false); },
  async sur() {
    if (this.calisiyor) return; this.calisiyor = true; const n = this.no; Olay.emit('konus', true);
    while (this.kuyruk.length && n === this.no) {
      const o = this.kuyruk.shift(); Olay.emit('cumle', o.t);
      try { if (o.b) { const b = await o.b; if (n !== this.no) return; await this.cal(b, n); } else await this.cihaz(o.t, n); } catch (e) { if (n !== this.no) return; if (o.b && !this.bulutHata++) bildir('Doğal ses alınamadı, cihaz sesi kullanılıyor.'); await this.cihaz(o.t, n).catch(() => {}); }
    }
    if (n !== this.no) return; this.calisiyor = false; Kure.ses = 0; Olay.emit('konus', false); const b = this.bitince; if (b && !this.kuyruk.length && !this.bekleyen) { this.bitince = null; b(); }
  },
  cihaz(t, n) {
    return new Promise((ok) => {
      if (!('speechSynthesis' in window)) return ok();
      const u = new SpeechSynthesisUtterance(t); const v = this.cihazSes(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = A.dinlemeDil; u.rate = A.sesHiz; u.pitch = A.sesTon;
      let z; const s = setInterval(() => { Kure.ses = 0.25 + Math.random() * 0.45; }, 110); const bit = () => { clearInterval(s); clearTimeout(z); this.an = null; ok(); };
      this.an = bit; u.onend = bit; u.onerror = bit; z = setTimeout(bit, 5000 + t.length * 160 / A.sesHiz); this._u = u; if (n === this.no) speechSynthesis.speak(u); else bit();
    });
  },
  cal(b, n) {
    return new Promise((ok, no) => {
      this.oge ||= new Audio(); const a = this.oge; const u = URL.createObjectURL(b); a.src = u; a.playbackRate = A.sesHiz; const s = setInterval(() => { Kure.ses = 0.25 + Math.random() * 0.5; }, 100);
      const bit = (e) => { clearInterval(s); a.onended = a.onerror = null; URL.revokeObjectURL(u); this.an = null; if (e) no(e); else ok(); }; this.an = () => bit(); a.onended = () => bit(); a.onerror = () => bit(new Error('Ses çalınamadı')); if (n === this.no) a.play().catch(bit); else bit();
    });
  },
  async bulut(t, kay = this.kaynak()) {
    const l = BULUT_SES[kay].sesler; const s = l.some((x) => x[0] === A.sesAd) ? A.sesAd : l[0][0]; const tarz = 'Doğal, sıcak ve akıcı bir konuşma tonu. Metin hangi dildeyse o dilin ana dili konuşuru gibi oku.';
    if (kay === 'puter') { const p2 = await Puter.yukle(); const [sa, ad] = s.split(':'); const o = sa === 'openai' ? { provider: 'openai', model: 'gpt-4o-mini-tts', voice: ad, instructions: tarz } : sa === 'gemini' ? { provider: 'gemini', voice: ad, instructions: tarz } : { provider: 'elevenlabs', model: 'eleven_multilingual_v2' }; const r = await ogeyiSakla(await p2.ai.txt2speech(t, o)); if (!r.blob) throw new Error('Ses gelmedi'); return r.blob; }
    if (kay === 'gemini') {
      const m = (await Katalog.al('gemini')).filter((x) => x.tts).map((x) => x.id).sort((a, b) => surum(b) - surum(a) || a.length - b.length).find((x) => /flash/.test(x)); if (!m) throw new Error('Gemini ses modeli yok');
      const r = await getir(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': anahtar('gemini') }, body: JSON.stringify({ contents: [{ parts: [{ text: t }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: s } } } } }) }, 40000); if (!r.ok) throw await yanitHata(r);
      const d = (await r.json()).candidates?.[0]?.content?.parts?.find((x) => x.inlineData)?.inlineData; if (!d) throw new Error('Ses gelmedi'); const h = atob(d.data); const u = new Uint8Array(h.length); for (let i = 0; i < h.length; i++) u[i] = h.charCodeAt(i); return /wav|mp3|mpeg/.test(d.mimeType) ? new Blob([u], { type: d.mimeType }) : pcmWav(u, +(d.mimeType.match(/rate=(\d+)/) || [])[1] || 24000);
    }
    const r = await getir(taban('pollinations') + '/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + anahtar('pollinations') }, body: JSON.stringify({ input: t, voice: s, response_format: 'mp3' }) }, 60000); if (!r.ok) throw await yanitHata(r); return r.blob();
  },
};
try { speechSynthesis.onvoiceschanged = () => Olay.emit('sesler'); speechSynthesis.getVoices(); } catch { /* yok say */ }

// Ses kaydını yazıya çevirir (tarayıcının kendi tanıması yoksa ya da çalışmıyorsa)
async function sestenYazi(b) {
  const d = A.dinlemeDil.slice(0, 2);
  if (hazirMi('groq')) { const f = new FormData(); f.append('file', b, 'ses.' + (/mp4/.test(b.type) ? 'mp4' : /wav/.test(b.type) ? 'wav' : 'webm')); f.append('model', 'whisper-large-v3-turbo'); f.append('language', d); const r = await getir(taban('groq') + '/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + anahtar('groq') }, body: f }, 60000); if (!r.ok) throw await yanitHata(r); return (await r.json()).text || ''; }
  if (hazirMi('gemini')) { const m = (await adaylar('gemini', 'hizli'))[0]; const r = await getir(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': anahtar('gemini') }, body: JSON.stringify({ contents: [{ parts: [{ text: 'Bu ses kaydını konuşulan dilde aynen yazıya dök. Yalnızca söylenenleri yaz. Konuşma yoksa boş bırak.' }, { inline_data: { mime_type: b.type.split(';')[0] || 'audio/webm', data: (await blobData(b)).split(',')[1] } }] }] }) }, 60000); if (!r.ok) throw await yanitHata(r); return ((await r.json()).candidates?.[0]?.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || '').join('').trim(); }
  if (hazirMi('puter')) { const p2 = await Puter.yukle(); const r = await p2.ai.speech2txt(b, { language: d }); return typeof r === 'string' ? r : r.text || ''; }
  if (hazirMi('pollinations')) { const f = new FormData(); f.append('file', b, 'ses.webm'); f.append('model', 'openai/whisper-large-v3'); const r = await getir(taban('pollinations') + '/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + anahtar('pollinations') }, body: f }, 60000); if (!r.ok) throw await yanitHata(r); return (await r.json()).text || ''; }
  throw new ZekaHata('bagsiz', 'Bu tarayıcıda konuşma tanıma yok. Ayarlardan ücretsiz Groq ya da Gemini anahtarı ekleyince ses kaydı yazıya çevrilir.');
}
const mikHata = (e) => (SAYFADA ? 'Bu görünümde mikrofon kapalı. Yazınca sesli yanıtlarım; klavyendeki mikrofon tuşu da olur.' : /not-allowed|NotAllowed|service-not|Permission/i.test(e) ? 'Mikrofon izni kapalı. Tarayıcının site ayarlarından mikrofona izin ver.' : /audio-capture|NotFound/i.test(e) ? 'Mikrofon bulunamadı.' : /network/i.test(e) ? 'Konuşma tanıma servisine ulaşılamadı.' : 'Dinleme başlatılamadı.');

const Dinle = {
  r: null, acik: false, no: 0,
  bas({ ara, son, hata, seviye }) {
    this.dur(); this.acik = true; const n = ++this.no;
    const kayitla = () => this.kayit(n, { son, hata, seviye, ara });
    if (!SR || this.srBozuk) return kayitla();
    const r = new SR(); this.r = r; r.lang = A.dinlemeDil; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1; let t = '', k = false;
    r.onresult = (e) => { t = ''; let g = ''; for (const x of e.results) { if (x.isFinal) t += x[0].transcript; else g += x[0].transcript; } seviye?.(0.35 + Math.random() * 0.4); ara?.((t + ' ' + g).trim()); this.son1 = (t + ' ' + g).trim(); };
    r.onspeechend = () => seviye?.(0); this.son1 = '';
    r.onerror = (e) => { if (n !== this.no || e.error === 'no-speech' || e.error === 'aborted') return; k = true; if (/network|service-not-allowed|language-not/.test(e.error) && bagliMotorlar().some((x) => /groq|gemini|puter|pollinations/.test(x))) { this.srBozuk = true; kayitla(); } else { this.acik = false; hata?.(mikHata(e.error)); } };
    r.onend = () => { if (n !== this.no || k) return; this.acik = false; this.r = null; seviye?.(0); son?.((t || this.son1).trim()); };
    try { r.start(); } catch (e) { this.acik = false; hata?.(mikHata(String(e.name))); }
  },
  async kayit(n, { son, hata, seviye, ara }) {
    let akis; try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('NotFound'); akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { this.acik = false; return hata?.(mikHata(e.name + e.message)); }
    if (n !== this.no) return akis.getTracks().forEach((x) => x.stop());
    const tur = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)); let k; try { k = new MediaRecorder(akis, tur ? { mimeType: tur } : {}); } catch { akis.getTracks().forEach((x) => x.stop()); this.acik = false; return hata?.('Bu tarayıcı ses kaydedemiyor.'); }
    const p2 = []; k.ondataavailable = (e) => e.data.size && p2.push(e.data); const c = Ses.ctx(), an = c.createAnalyser(); an.fftSize = 512; const kay = c.createMediaStreamSource(akis); kay.connect(an); const v = new Uint8Array(512); let konustu = false, sessiz = 0, bas = performance.now(), son1 = bas, zemin = 0.012;
    const olc = setInterval(() => { an.getByteTimeDomainData(v); let s = 0; for (const x of v) s += ((x - 128) / 128) ** 2; const g = Math.sqrt(s / v.length), t = performance.now(); seviye?.(sinir(g * 7, 0, 1)); if (g > Math.max(0.03, zemin * 3)) { if (!konustu) ara?.('Dinliyorum…'); konustu = true; sessiz = 0; } else { zemin = zemin * 0.97 + g * 0.03; sessiz += t - son1; } son1 = t; if ((konustu && sessiz > 1300) || t - bas > 60000 || (!konustu && t - bas > 9000)) bit(); }, 60);
    const bit = () => { clearInterval(olc); try { k.stop(); } catch { /* durmuş */ } }; this.bitir = bit;
    k.onstop = async () => { clearInterval(olc); kay.disconnect(); akis.getTracks().forEach((x) => x.stop()); if (n !== this.no) return; this.acik = false; seviye?.(0); if (!konustu) return son?.(''); ara?.('Yazıya çevriliyor…'); try { son?.((await sestenYazi(new Blob(p2, { type: k.mimeType }))).trim()); } catch (e) { hata?.(hataYorumla(e).message); } }; k.start();
  },
  tamam() { if (this.r) try { this.r.stop(); } catch { /* durmuş */ } else this.bitir?.(); },
  dur() { this.no++; this.acik = false; if (this.r) try { this.r.abort(); } catch { /* durmuş */ } this.r = null; const b = this.bitir; this.bitir = null; b?.(); },
};

// ---------- Tam ekran sesli mod ----------
const SesliMod = {
  k: null, kam: null, bos: 0, sessiz: false, kontrol: null,
  ac() {
    if (this.k) return; Konus.hazirla(); Ses.cal('dinle');
    const k = this.k = el(`<div class="sesli" role="dialog" aria-modal="true" aria-label="Sesli sohbet"><header><button class="dg" data-b="kapat" aria-label="Sesli moddan çık">${ic('x')}</button><b>Sesli sohbet</b><button class="dg" data-b="ayar" aria-label="Ses ayarları">${ic('sliders-horizontal')}</button></header><button class="kure-yer" data-b="kure" aria-label="Konuş ya da sustur"></button><video playsinline muted hidden></video><p class="sesli-durum" aria-live="polite"></p><p class="sesli-yazi"></p><form class="sesli-form" hidden><input class="gr" placeholder="Yaz ya da klavyenle söyle" aria-label="Yazarak konuş" autocomplete="off" enterkeyhint="send"><button class="bt ana" aria-label="Gönder">${ic('arrow-up')}</button></form><nav><button class="yuv" data-b="kamera" aria-pressed="false">${ic('camera')}<span>Kamera</span></button><button class="yuv buyuk" data-b="mik" aria-pressed="true">${ic('mic')}<span>Mikrofon</span></button><button class="yuv" data-b="altyazi" aria-pressed="${A.altyazi}">${ic('type')}<span>Altyazı</span></button></nav></div>`);
    $('.sesli-form', k).onsubmit = (e) => { e.preventDefault(); const i = $('input', k), t = i.value.trim(); if (!t) return; i.value = ''; this.kes(); Dinle.dur(); this.yanitla(t); };
    document.body.append(k); Kure.tak($('.kure-yer', k)); this.sessiz = false; this.elle = false; this.bos = 0; k.classList.toggle('altyazisiz', !A.altyazi);
    k.onclick = (e) => { const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return; Ses.cal('tik'); if (b === 'kapat') this.kapat(); else if (b === 'ayar') Ayarlar.ac('ses'); else if (b === 'kamera') this.kamera(); else if (b === 'altyazi') { ayarKaydet({ altyazi: !A.altyazi }); k.classList.toggle('altyazisiz', !A.altyazi); e.target.closest('button').setAttribute('aria-pressed', A.altyazi); } else if (b === 'mik') { this.sessiz = !this.sessiz; const m = e.target.closest('button'); m.setAttribute('aria-pressed', !this.sessiz); $('svg', m).outerHTML = ic(this.sessiz ? 'mic-off' : 'mic'); if (this.sessiz) { Dinle.dur(); this.durum('bekle', 'Mikrofon kapalı'); } else this.dinle(); } else if (b === 'kure') { if (this.hal === 'dinle') Dinle.tamam(); else { this.kes(); this.sessiz = false; $('[data-b="mik"]', k).setAttribute('aria-pressed', 'true'); this.dinle(); } } };
    this.c1 = (t) => { if (this.k && this.hal === 'konus') this.yaz(t); }; if (!this.bagli) { this.bagli = true; Olay.on('cumle', (x) => this.c1?.(x)); } this.dinle();
  },
  durum(h, t) { this.hal = h; Kure.durum = h; if (this.k) { $('.sesli-durum', this.k).textContent = t; this.k.dataset.hal = h; } },
  yaz(t) { if (this.k) $('.sesli-yazi', this.k).textContent = t; },
  kes() { this.kontrol?.abort(); this.kontrol = null; Konus.sus(); },
  dinle() {
    if (!this.k || this.sessiz) return; this.durum('dinle', 'Seni dinliyorum'); this.yaz('');
    Dinle.bas({ seviye: (v) => { Kure.ses = v; }, ara: (t) => this.yaz(t), hata: (h) => { $('.sesli-form', this.k).hidden = false; this.elle = true; this.durum('bekle', SAYFADA ? h : h + ' Denemek için küreye dokun ya da yaz.'); if (!SAYFADA) Ses.cal('hata'); }, son: (t) => { if (!this.k) return; if (!t) { if (++this.bos < 3 && A.surekli) return this.dinle(); this.bos = 0; return this.durum('bekle', 'Konuşmak için küreye dokun'); } this.bos = 0; this.yanitla(t); } });
  },
  async yanitla(t) {
    this.yaz(t); this.durum('dusun', 'Düşünüyorum'); Ses.cal('sus'); const c = this.kontrol = new AbortController(); let okunan = 0, basladi = false; const dosyalar = [];
    if (this.kam) { const f = await this.kare(); if (f) dosyalar.push(f); }
    const bitir = () => { if (this.k && this.kontrol === c) { this.kontrol = null; if (A.surekli && !this.elle) this.dinle(); else this.durum('bekle', this.elle ? 'Sıradakini yaz' : 'Konuşmak için küreye dokun'); } };
    Konus.sus(); Konus.bekleyen = true; Konus.bitince = bitir;
    const akit = (m, son) => { if (c.signal.aborted) return; const d = m.metin.slice(okunan); const i = son ? d.length : Math.max(d.lastIndexOf('. '), d.lastIndexOf('! '), d.lastIndexOf('? '), d.lastIndexOf('\n')) + 1; if (i > (basladi || son ? 0 : 12) && d.slice(0, i).trim()) { okunan += i; if (!basladi) { basladi = true; this.durum('konus', 'Kesmek için küreye dokun'); } Konus.ekle(d.slice(0, i)); } };
    try { const m = await Sohbet.gonder(t, { dosyalar, ses: true, signal: c, akit }); Konus.bekleyen = false; if (c.signal.aborted) return; if (m?.hata) throw new Error(m.hata); akit(m, true); if (!Konus.calisiyor && !Konus.kuyruk.length) { Konus.bitince = null; bitir(); } } catch (e) { Konus.bekleyen = false; if (!c.signal.aborted && this.k) { this.durum('bekle', String(e.message || e)); this.kontrol = null; } }
  },
  async kamera() {
    const b = $('[data-b="kamera"]', this.k), v = $('video', this.k);
    if (this.kam) { this.kam.getTracks().forEach((x) => x.stop()); this.kam = null; v.hidden = true; b.setAttribute('aria-pressed', 'false'); return; }
    try { this.kam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 960 } } }); v.srcObject = this.kam; v.hidden = false; await v.play(); b.setAttribute('aria-pressed', 'true'); bildir('Artık gösterdiğini de görüyorum. Sorunu söyle.'); } catch { this.kam = null; bildir('Kamera açılamadı. İzinleri kontrol et.', 'hata'); }
  },
  async kare() { const v = $('video', this.k); if (!v?.videoWidth) return null; const c = document.createElement('canvas'); const o = Math.min(1, 900 / v.videoWidth); c.width = v.videoWidth * o; c.height = v.videoHeight * o; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8)); const m = await Medya.ekle(b, { tur: 'ek', istem: 'Kamera' }); return { id: m.id, ad: 'kamera.jpg', gorsel: true }; },
  kapat() { if (!this.k) return; this.kes(); Dinle.dur(); this.kam?.getTracks().forEach((x) => x.stop()); this.kam = null; this.c1 = null; const k = this.k; this.k = null; Kure.durum = 'bekle'; Kure.ses = 0; k.classList.add('git'); setTimeout(() => { Arayuz.kureYerlestir(); k.remove(); }, 180); Sohbet.ciz(); },
};
