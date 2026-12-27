// Fakes every outside service so the whole app can be driven without the internet.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const sse = (l) => l.map((x) => `data: ${JSON.stringify(x)}\n\n`).join('') + 'data: [DONE]\n\n';
const parca = (t) => { const p = []; for (let i = 0; i < t.length; i += 18) p.push({ choices: [{ delta: { content: t.slice(i, i + 18) } }] }); return p; };
const arac = (name, a) => [{ choices: [{ delta: { tool_calls: [{ index: 0, id: 'c1', type: 'function', function: { name, arguments: JSON.stringify(a) } }] } }] }];

// cevap(istek) -> string | {arac:[ad, girdi]} | {durum: 429}
module.exports = async (ctx, durum = {}) => {
  const kayit = durum.kayit = []; durum.sayac = 0;
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, async (r) => {
    const q = r.request(), u = new URL(q.url()); const js = (b, status = 200) => r.fulfill({ status, headers: H, contentType: 'application/json', body: JSON.stringify(b) });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H }); kayit.push(q.method() + ' ' + u.host + u.pathname);
    if (/\/chat\/completions$/.test(u.pathname) || u.host + u.pathname === 'text.pollinations.ai/openai') {
      const g = JSON.parse(q.postData()); durum.sayac++; durum.son = g; const c = await (durum.cevap || (() => 'Merhaba, buradayım.'))(g, u.host, durum.sayac);
      if (c.durum) return r.fulfill({ status: c.durum, headers: { ...H, ...(c.bekle ? { 'retry-after': String(c.bekle), 'access-control-expose-headers': 'Retry-After' } : {}) }, contentType: 'application/json', body: JSON.stringify({ error: { message: c.mesaj || 'hata', code: c.durum } }) }); if (durum.gecikme) await new Promise((s) => setTimeout(s, durum.gecikme));
      return r.fulfill({ status: 200, headers: H, contentType: 'text/event-stream', body: sse(c.arac ? arac(...c.arac) : parca(c)) });
    }
    if (u.host === 'generativelanguage.googleapis.com' && u.pathname === '/v1beta/models') { if (q.headers()['x-goog-api-key'] === 'AIzaKOTU') return js({ error: { message: 'API key not valid. Please pass a valid API key.', code: 400 } }, 400); return js({ models: ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash-image', 'gemini-3.5-flash-preview-tts'].map((n) => ({ name: 'models/' + n, displayName: n, supportedGenerationMethods: ['generateContent'], inputTokenLimit: 1e6 })) }); }
    if (/generateContent$/.test(u.pathname)) { const g = JSON.parse(q.postData()); if (/image/.test(u.pathname)) return js({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: PNG.toString('base64') } }] } }] }); if (/tts/.test(u.pathname)) return js({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(4800).toString('base64') } }] } }] }); if (g.tools) return js({ candidates: [{ content: { parts: [{ text: 'Arama özeti: 2026 verisi 42.' }] }, groundingMetadata: { groundingChunks: [{ web: { uri: 'https://ornek.com/haber', title: 'Örnek haber' } }] } }] }); return js({ candidates: [{ content: { parts: [{ text: 'dikte metni' }] } }] }); }
    if (u.host === 'api.mymemory.translated.net') return durum.ceviriDolu ? js({ responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.' }, responseStatus: 429 }, 429) : (durum.ceviri = (durum.ceviri || 0) + 1) === 1 ? js({}, 503) : js({ responseData: { translatedText: 'A wooden ship &#39;above&#39; the clouds' }, responseStatus: 200 });
    if (u.host === 'text.pollinations.ai') return js([{ name: 'openai-fast', description: 'Nemotron 3.5 Lightning, no reasoning (Azure)', tier: 'anonymous', output_modalities: ['text'], tools: true, vision: false, aliases: ['openai'] }]);
    if (u.host === 'image.pollinations.ai') { const t = Date.now(); if (t < (durum.gorselAra || 0)) return r.fulfill({ status: 402, headers: { ...H, 'retry-after': '1', 'access-control-expose-headers': 'Retry-After' }, contentType: 'application/json', body: JSON.stringify({ error: { message: 'Free limit reached: 1 image every 45 seconds per network.' } }) }); durum.gorselAra = t + 1500; return r.fulfill({ status: 200, headers: H, contentType: 'image/png', body: PNG }); }
    if (u.host === 'api.groq.com' && /models$/.test(u.pathname)) return js({ data: [{ id: 'openai/gpt-oss-120b', context_window: 131072 }, { id: 'llama-3.3-70b-versatile', context_window: 131072 }, { id: 'whisper-large-v3' }] });
    if (/wikipedia\.org$/.test(u.host)) return js({ query: { pages: { 1: { index: 1, title: 'Kara delik', extract: 'Kara delik, kütle çekimi çok güçlü olan gök cismidir. Işık bile kaçamaz. İlk görüntü 2019 yılında yayımlandı.', fullurl: `https://${u.host}/wiki/Kara_delik` } } } });
    if (u.host === 'api.duckduckgo.com') return js({ AbstractText: '', RelatedTopics: [] });
    if (u.host === 'api.gdeltproject.org') return js({ articles: [{ title: 'Yeni teleskop ilk görüntüsünü yolladı', url: 'https://haber.example/1', domain: 'haber.example', seendate: '20261226T101500Z' }] });
    if (u.host === 'r.jina.ai') return r.fulfill({ status: 200, headers: H, contentType: 'text/plain', body: 'Sayfa metni. '.repeat(80) });
    if (u.host === 'geocoding-api.open-meteo.com') return js({ results: [{ name: 'İstanbul', admin1: 'İstanbul', country: 'Türkiye', latitude: 41, longitude: 29 }] });
    if (u.host === 'api.open-meteo.com') return js({ current: { temperature_2m: 11.4, apparent_temperature: 9.2, relative_humidity_2m: 71, wind_speed_10m: 14, weather_code: 2 }, daily: { time: [0, 1, 2, 3, 4, 5, 6].map((i) => `2026-12-${27 + (i > 4 ? 4 : i)}`), weather_code: [2, 61, 3, 0, 1, 61, 0], temperature_2m_max: [12, 10, 9, 13, 14, 11, 12], temperature_2m_min: [7, 6, 4, 5, 8, 6, 7], precipitation_probability_max: [0, 80, 20, 0, 0, 65, 5] } });
    if (u.host === 'open.er-api.com') return js({ rates: { TRY: 43.21, USD: 1, EUR: 0.9 }, time_last_update_utc: 'Sun, 27 Dec 2026' });
    if (u.host === 'api.coingecko.com') return js({ bitcoin: { try: 4000000, try_24h_change: 1.2 } });
    if (u.host === 'api.openverse.org') { if (/thumb/.test(u.pathname)) return r.fulfill({ status: 200, headers: H, contentType: 'image/png', body: PNG }); return js({ results: Array.from({ length: 6 }, (_, i) => ({ id: 'x' + i, title: 'Foto ' + i, thumbnail: `https://api.openverse.org/v1/images/x${i}/thumb/`, url: `https://api.openverse.org/v1/images/x${i}/thumb/b.png`, creator: 'Ali', license: 'by', license_version: '4.0', foreign_landing_url: 'https://ornek.com' })) }); }
    if (u.host === 'aihorde.net') { if (/async$/.test(u.pathname)) return js({ id: 'is1' }, 202); if (/check/.test(u.pathname)) return js({ done: true, wait_time: 0 }); if (/status/.test(u.pathname)) return js({ done: true, generations: [{ img: PNG.toString('base64') }] }); return js({}); }
    if (u.host === 'oai.aihorde.net') return js({ data: [{ id: 'koboldcpp/gemma-3-12b', name: 'gemma' }] });
    if (u.host === 'cdn.jsdelivr.net' && durum.cdn) { const b = durum.cdn(u.pathname); if (b) return r.fulfill({ status: 200, headers: H, contentType: /css$/.test(u.pathname) ? 'text/css' : 'text/javascript', body: b }); }
    return r.fulfill({ status: 404, headers: H, body: 'yok' });
  });
  return durum;
};
