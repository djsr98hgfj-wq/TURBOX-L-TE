// ---------- Sohbet: mesajlar, akış, kartlar ----------
const hataKarti = (m) => `<div class="hata-kart">${ic('circle-alert')}<div><b>Yanıt alınamadı</b><p>${esc(m.hata)}</p><div class="satir"><button class="bt" data-e="yenile">${ic('refresh-cw')}Tekrar dene</button>${m.hataTur === 'kisit' || (m.hataTur === 'ag' && YEREL) ? `<button class="bt ana" data-e="nasil">${ic('circle-help')}Nasıl açılır?</button>` : ''}${m.hataTur === 'kota' && !A.hordeAcik && !A.yedekAg ? `<button class="bt ana" data-e="topluluk">${ic('users')}Topluluk ağıyla sürdür</button>` : ''}${m.hataTur === 'bagsiz' || m.hataTur === 'anahtar' || m.hataTur === 'bakiye' || m.hataTur === 'kota' ? `<button class="bt${m.hataTur === 'kota' && !A.hordeAcik && !A.yedekAg ? '' : ' ana'}" data-e="bagla">${ic('plug')}${m.hataTur === 'kota' ? 'Ücretsiz anahtar bağla' : 'Bağlantılar'}</button>` : ''}</div>${m.hataTur === 'kota' && !A.hordeAcik && !A.yedekAg ? `<p class="ipucu-yazi">Topluluk ağı anahtarsızdır ama yavaştır. ${HORDE_NOT}</p>` : ''}${m.hataKod ? `<small class="soluk">Hata kodu: ${esc(m.hataKod)}</small>` : ''}</div></div>`;

const Kart = {
  hava: (v) => { const mn = Math.min(...v.gunler.map((g) => g.enAz)), mx = Math.max(...v.gunler.map((g) => g.enCok)), a = Math.max(1, mx - mn); return `<div class="kart hava"><header><div><b>${esc(v.yer)}</b><span>${esc(v.simdi.durum)}, hissedilen ${v.simdi.hissedilen}°</span></div><strong>${v.simdi.derece}°</strong></header><p>Nem %${v.simdi.nem}, rüzgâr ${v.simdi.ruzgar} km/sa</p><ul>${v.gunler.map((g) => `<li><span>${esc(g.gun)}</span>${ic((HAVA[g.kod] || [0, 'cloud-sun'])[1])}<em>${g.yagis ? '%' + g.yagis : ''}</em><i>${g.enAz}°</i><u><s style="left:${(g.enAz - mn) / a * 100}%;right:${(mx - g.enCok) / a * 100}%"></s></u><i>${g.enCok}°</i></li>`).join('')}</ul></div>`; },
  fotolar: (l) => `<div class="fotolar">${l.map((x) => `<a href="${esc(guvenliUrl(x.sayfa))}" target="_blank" rel="noopener noreferrer" title="${esc(x.baslik)}, ${esc(x.yapan)} (${esc(x.lisans)})"><img loading="lazy" referrerpolicy="no-referrer" src="${esc(guvenliUrl(x.kucuk))}" alt="${esc(x.baslik)}"></a>`).join('')}</div>`,
  sesler: (l) => `<div class="kart sesler">${l.map((x) => `<div><b>${esc(x.baslik)}</b><span>${esc(x.yapan)}, ${esc(x.lisans)}</span><audio controls preload="none" src="${esc(guvenliUrl(x.url))}"></audio></div>`).join('')}</div>`,
  grafik: (v) => Grafik.kur(v),
  beste: (v, i) => `<div class="kart beste" data-beste="${i}"><button class="oynat" data-e="beste-cal" aria-label="Çal">${ic('play')}</button><div><b>${esc(v.ad)}</b><span>${v.bpm} bpm, ${Math.round(v.vurus * 60 / v.bpm)} sn, ${v.izler.map((z) => z.calgi).join(', ')}</span><svg viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden="true">${v.izler.filter((z) => z.calgi !== 'davul').flatMap((z) => z.notalar.slice(0, 260).map(([n, s, t]) => `<rect x="${t / v.vurus * 400}" y="${sinir(44 - (n - 28) / 66 * 44, 0, 42)}" width="${Math.max(1.5, s / v.vurus * 400 - 0.6)}" height="2"/>`)).join('')}</svg></div><button class="dg" data-e="beste-indir" aria-label="WAV indir">${ic('download')}</button></div>`,
};

// ---------- Grafik (SVG): ince işaretler, tek eksen, ipucu ve tablo görünümü ----------
const Grafik = {
  say: (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: Math.abs(n) < 10 ? 2 : Math.abs(n) < 1000 ? 1 : 0 }),
  kur(v) {
    const S = v.seriler; const h = v.etiketler;
    return `<figure class="kart grafik" data-g="${esc(JSON.stringify(v))}"><figcaption><b>${esc(v.baslik)}</b>${v.birim ? `<span>${esc(v.birim)}</span>` : ''}</figcaption>${S.length > 1 ? `<ul class="lejant">${S.map((s, i) => `<li><i style="background:var(--g${i + 1})"></i>${esc(s.ad)}</li>`).join('')}</ul>` : ''}<div class="g-alan"></div><details><summary>Tabloyu göster</summary><div class="tablo"><table><thead><tr><th></th>${S.map((s) => `<th>${esc(s.ad)}</th>`).join('')}</tr></thead><tbody>${h.map((e, i) => `<tr><td>${esc(e)}</td>${S.map((s) => `<td style="text-align:right">${Number.isFinite(s.degerler[i]) ? this.say(s.degerler[i]) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></figure>`;
  },
  ciz(f) {
    const v = JSON.parse(f.dataset.g), a = $('.g-alan', f), W = a.clientWidth; if (!W) return; const H = 220, S = v.seriler, L = v.etiketler, n = L.length;
    const d = S.flatMap((s) => s.degerler).filter(Number.isFinite); if (!d.length) return; let mn = Math.min(0, ...d), mx = Math.max(0, ...d); if (v.tur === 'cizgi' && Math.min(...d) > 0 && Math.min(...d) > Math.max(...d) * 0.6) mn = Math.min(...d);
    const ham = (mx - mn || 1) / 4, b10 = 10 ** Math.floor(Math.log10(ham)), ad = [1, 2, 2.5, 5, 10].map((x) => x * b10).find((x) => x >= ham); mn = Math.floor(mn / ad) * ad; mx = Math.ceil(mx / ad) * ad; if (mx === mn) mx += ad;
    const iz = []; for (let x = mn; x <= mx + ad / 2; x += ad) iz.push(+x.toPrecision(12)); const sol = Math.min(80, 10 + Math.max(...iz.map((x) => this.say(x).length)) * 7.2), sag = 8, ust = 14, alt = 28, w = W - sol - sag, hh = H - ust - alt; const Y = (x) => ust + (mx - x) / (mx - mn) * hh; const grup = w / n; const X = (i) => sol + (v.tur === 'cizgi' && n > 1 ? i * (w - 16) / (n - 1) + 8 : (i + 0.5) * grup);
    const enSik = Math.max(1, Math.ceil(Math.max(...L.map((x) => Math.min(14, x.length))) * 7.2 / (v.tur === 'cizgi' && n > 1 ? (w - 16) / (n - 1) : grup)));
    let g = iz.map((x) => `<line x1="${sol}" x2="${W - sag}" y1="${Y(x)}" y2="${Y(x)}" class="${x === 0 ? 'eks' : 'izg'}"/><text x="${sol - 6}" y="${Y(x) + 4}" text-anchor="end">${this.say(x)}</text>`).join('');
    g += L.map((x, i) => (i % enSik === 0 ? `<text x="${X(i)}" y="${H - 8}" text-anchor="${v.tur === 'cizgi' && n > 1 && i === 0 ? 'start' : v.tur === 'cizgi' && n > 1 && i === n - 1 ? 'end' : 'middle'}">${esc(x.length > 14 ? x.slice(0, 13) + '…' : x)}</text>` : '')).join('');
    if (v.tur === 'cizgi') S.forEach((s, k) => { let p2 = '', kop = true; s.degerler.slice(0, n).forEach((x, i) => { if (!Number.isFinite(x)) { kop = true; return; } p2 += `${kop ? 'M' : 'L'}${X(i).toFixed(1)} ${Y(x).toFixed(1)}`; kop = false; }); const j = s.degerler.slice(0, n).findLastIndex(Number.isFinite); g += `<path d="${p2}" fill="none" stroke="var(--g${k + 1})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${j >= 0 ? `<circle cx="${X(j)}" cy="${Y(s.degerler[j])}" r="4.5" fill="var(--g${k + 1})" stroke="var(--yuzey)" stroke-width="2"/>` : ''}`; });
    else { const bw = Math.min(34, (grup * 0.72) / S.length - 2); S.forEach((s, k) => s.degerler.slice(0, n).forEach((x, i) => { if (!Number.isFinite(x)) return; const x0 = X(i) + (k - S.length / 2) * (bw + 2) + 1, y0 = Y(Math.max(0, x)), y1 = Y(Math.min(0, x)), r = Math.min(4, bw / 2, (y1 - y0) || 0); g += x >= 0 ? `<path d="M${x0} ${y1}V${y0 + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y1}z" fill="var(--g${k + 1})"/>` : `<path d="M${x0} ${y0}V${y1 - r}q0 ${r} ${r} ${r}h${bw - 2 * r}q${r} 0 ${r} ${-r}V${y0}z" fill="var(--g${k + 1})"/>`; if (S.length === 1 && n <= 10) g += `<text class="deg" x="${X(i)}" y="${x >= 0 ? y0 - 5 : y1 + 13}" text-anchor="middle">${this.say(x)}</text>`; })); }
    a.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(v.baslik)}">${g}<line class="im" y1="${ust}" y2="${H - alt}" visibility="hidden"/></svg><div class="ipucu" hidden></div>`;
    const ip = $('.ipucu', a), im = $('.im', a); const git = () => { ip.hidden = true; im.setAttribute('visibility', 'hidden'); };
    a.onpointermove = (e) => { const x = e.clientX - a.getBoundingClientRect().left; let i = 0, m = 1e9; for (let k = 0; k < n; k++) if (Math.abs(X(k) - x) < m) { m = Math.abs(X(k) - x); i = k; } ip.innerHTML = `<b>${esc(L[i])}</b>${S.map((s, k) => `<span><i style="background:var(--g${k + 1})"></i>${S.length > 1 ? esc(s.ad) + ' ' : ''}${Number.isFinite(s.degerler[i]) ? this.say(s.degerler[i]) : '–'} ${esc(v.birim)}</span>`).join('')}`; ip.hidden = false; ip.style.left = sinir(X(i) - ip.offsetWidth / 2, 0, W - ip.offsetWidth) + 'px'; im.setAttribute('x1', X(i)); im.setAttribute('x2', X(i)); im.setAttribute('visibility', 'visible'); }; a.onpointerleave = git;
  },
  hepsi(k = document) { $$('.grafik', k).forEach((f) => this.ciz(f)); },
};
addEventListener('resize', () => { clearTimeout(Grafik.z); Grafik.z = setTimeout(() => Grafik.hepsi(), 150); });

const Sohbet = {
  l: [], s: null, is: null, ekler: [], mod: '', enAlt: true,
  async bas() { this.l = (await DB.hepsi('sohbet')).sort((a, b) => b.ts - a.ts); this.yeni(true); },
  yeni(sessiz) { if (this.is) this.durdur(); this.s = { id: uid(), baslik: '', mesajlar: [], ts: Date.now(), kisilik: A.kisilik }; Konus.sus(); this.ciz(); Arayuz.sohbetListesi(); if (!sessiz) { Arayuz.git('sohbet'); if (matchMedia('(pointer:fine)').matches) $('#yaz').focus(); } },
  ac(id) { const s = this.l.find((x) => x.id === id); if (!s) return; if (this.is) this.durdur(); Konus.sus(); this.s = s; Arayuz.git('sohbet'); this.ciz(); this.alta(true); Arayuz.sohbetListesi(); },
  async kaydet(s = this.s, ts = Date.now()) { if (s.silindi) return; s.ts = ts; if (!this.l.includes(s)) this.l.unshift(s); this.l.sort((a, b) => b.ts - a.ts); const t = { ...s, mesajlar: s.mesajlar.map(({ ham, onMetin, ...m }) => m) }; await DB.koy('sohbet', structuredClone(t)); Arayuz.sohbetListesi(); },
  async sil(id) { const s = this.l.find((x) => x.id === id); if (!s) return; s.silindi = true; this.l = this.l.filter((x) => x.id !== id); await DB.sil('sohbet', id); if (this.s.id === id) this.yeni(true); Arayuz.sohbetListesi(); bildir('Sohbet silindi', '', 6000, { ad: 'Geri al', f: async () => { delete s.silindi; await this.kaydet(s, s.ts); } }); },
  durdur() { this.is?.abort(); this.is = null; },

  async gonder(metin, { dosyalar = [], ses, signal, akit, mod = this.mod, yeniden } = {}) {
    metin = String(metin || '').trim(); if (!metin && !dosyalar.length && !yeniden) return; if (this.is) { if (ses) this.durdur(); else return; }
    const s = this.s; const ilk = !s.mesajlar.length;
    if (!yeniden) s.mesajlar.push({ id: uid(), rol: 'ben', metin, dosyalar, ts: Date.now() });
    const soru = s.mesajlar.at(-1); const m = { id: uid(), rol: 'zeka', metin: '', adimlar: [], kaynaklar: [], medya: [], ts: Date.now(), suruyor: true, mod: mod || undefined, ...(yeniden?.eski ? { surumler: yeniden.eski } : {}) }; s.mesajlar.push(m);
    const c = this.is = signal || new AbortController(); this.ciz(); this.alta(true); Arayuz.durum(); if (!ses) { Ses.cal('gonder'); titret(); Kure.durum = 'dusun'; }
    this.kaydet();
    let z = 0; const degis = () => { akit?.(m); if (z) return; z = setTimeout(() => { z = 0; if (this.s === s) this.tazele(m); }, 55); }; const bas = performance.now();
    try {
      if (!bagliMotorlar().length) await serbest({ m, soru: soru.metin, signal: c.signal, degis });
      else if (mod === 'arastir') await arastir({ s, m, soru: soru.metin, signal: c.signal, degis });
      else if (mod === 'konsey') await konsey({ s, m, signal: c.signal, degis });
      else {
        const e = mod === 'dusun' ? { duzey: 'dahi', caba: 'high', ek: 'Bu soruda derin düşün: en az iki yaklaşımı karşılaştır, sonucu bağımsız bir yolla doğrula, sonra yanıtla.' } : {};
        await ajan({ s, m, signal: c.signal, degis, ses, ist: yeniden?.ist, ...e });
        // Tekrar kalkanı: yanıt öncekilere çok benziyorsa baştan yazdırılır
        if (A.kalkan && m.metin && !Tekrar.istendi(soru.metin) && !ses) { const o = s.mesajlar.slice(0, -1); if (Tekrar.bul(m.metin, o) > 0.5) { m.adimlar.push({ ik: 'refresh-cw', ad: 'Öncekine benzedi, baştan yazıldı', d: 'tamam' }); const eski = m.metin; m.metin = ''; degis(); await ajan({ s: { ...s, mesajlar: o }, m, signal: c.signal, degis, ek: `Az önce şu taslağı yazdın ama daha önce söylediklerinin tekrarıydı:\n${eski.slice(0, 1200)}\nBu taslaktaki cümleleri kullanma. Yeni bilgi, yeni örnek ya da farklı bir açı ver.` }).catch((x) => { if (x.tur === 'iptal') throw x; m.metin = eski; }); m.metin ||= eski; } }
      }
    } catch (h) { const e = hataYorumla(h); if (e.tur === 'iptal' || c.signal.aborted) m.durdu = true; else { if (e.tur === 'ag') await bekle(80); const kis = e.tur === 'ag' && Kisit.ag && !claudeModu(); m.hata = kis ? KISIT_YAZI : e.yarim ? 'Bağlantı yanıtın ortasında koptu.' : e.message; m.hataTur = kis ? 'kisit' : claudeModu() && /kota|bakiye|anahtar/.test(e.tur) ? 'izin' : e.tur; m.hataKod = kis ? 'onizleme-internetsiz' : (h instanceof ZekaHata ? e.kod : `uygulama-${h?.name || 'hata'}`); if (!(h instanceof ZekaHata)) console.error(h); } }
    delete m.ham; delete m.onMetin; m.suruyor = false; m.ms = Math.round(performance.now() - bas); for (const a of m.adimlar) if (a.d === 'suruyor') a.d = m.durdu ? 'hata' : 'tamam';
    if (yeniden?.eski && m.metin) m.surumler = [...yeniden.eski, m.metin]; if (this.is === c) this.is = null; clearTimeout(z); if (this.s === s) this.tazele(m); await this.kaydet(s); Arayuz.durum(); if (!ses) Kure.durum = 'bekle';
    if (!m.hata && !m.durdu && !ses) { Ses.cal('geldi'); if (A.otoOku) Konus.soyle(m.metin); }
    if (!m.hata && m.metin && !m.serbest) this.sonrasi(s, m, ilk && !s.baslik); else if (!s.baslik) { s.baslik = (metin || 'Görsel').slice(0, 48); await this.kaydet(s); Arayuz.durum(); }
    return m;
  },
  // Başlık ve devam soruları tek küçük istekte üretilir
  async sonrasi(s, m, baslikGerek) {
    const soru = [...s.mesajlar].reverse().find((x) => x.rol === 'ben'); if (baslikGerek) s.baslik = (soru.metin || 'Yeni sohbet').replace(/\s+/g, ' ').slice(0, 48);
    if (!/^(horde|hazir)$/.test(m.motor) && (A.oneriler || baslikGerek)) try { const j = await zamanAsimi(Zeka.sor(`Kullanıcı: ${soru.metin.slice(0, 700)}\nYardımcı: ${m.metin.slice(0, 1500)}\n\nKullanıcının dilinde yalnızca JSON yaz: {"baslik":"en çok 5 sözcüklük sohbet başlığı","sorular":["kullanıcının ağzından, birbirinden farklı 3 kısa devam mesajı"]}`, { json: true, enCok: 800, ufak: true }), 25000); if (j) { if (baslikGerek && j.baslik) s.baslik = String(j.baslik).slice(0, 60); if (A.oneriler && Array.isArray(j.sorular)) m.sorular = j.sorular.map(String).filter(Boolean).slice(0, 3); } } catch { /* öneri şart değil */ }
    if (this.s === s) this.tazele(m); await this.kaydet(s); Arayuz.durum();
  },
  yenile(id, ist) { const s = this.s; if (this.is) return; const i = s.mesajlar.findIndex((x) => x.id === id); if (i < 1) return; const e = s.mesajlar[i]; s.mesajlar = s.mesajlar.slice(0, i); s.mesajlar.at(-1); this.gonder('', { mod: e.mod, yeniden: { eski: e.metin && !e.hata ? (e.surumler || [e.metin]) : undefined, ist: ist || (e.metin && !e.hata ? `Az önceki soruya şu yanıtı vermiştin:\n${e.metin.slice(0, 1500)}\nAynı soruyu şimdi belirgin biçimde farklı ve daha iyi yanıtla.` : undefined) } }); },
  async duzenle(id) { const i = this.s.mesajlar.findIndex((x) => x.id === id), m = this.s.mesajlar[i]; $('#yaz').value = m.metin; this.ekler = [...(m.dosyalar || [])]; this.s.mesajlar = this.s.mesajlar.slice(0, i); this.ciz(); Arayuz.ekCiz(); Arayuz.boy(); $('#yaz').focus(); },

  mesajHtml(m) {
    if (m.rol === 'ben') return `<article class="ben" data-id="${m.id}">${(m.dosyalar || []).length ? `<div class="ekler">${m.dosyalar.map((f) => (f.gorsel ? `<img data-medya="${f.id}" alt="${esc(f.ad)}" data-e="buyut">` : `<span class="ek">${ic('file-text')}${esc(f.ad)}</span>`)).join('')}</div>` : ''}${m.metin ? `<div class="balon">${esc(m.metin).replace(/\n/g, '<br>')}</div>` : ''}<div class="ara"><button data-e="duzenle" aria-label="Düzenle">${ic('pencil')}</button><button data-e="kopya" aria-label="Kopyala">${ic('copy')}</button></div></article>`;
    return `<article class="zeka${m.suruyor ? ' suruyor' : ''}" data-id="${m.id}">${this.zekaIc(m)}</article>`;
  },
  zekaIc(m) {
    const suren = m.adimlar?.some((a) => a.d === 'suruyor'); const cok = (m.adimlar || []).length > 3;
    const ad = (m.adimlar || []).length ? `<details class="adimlar"${suren || !cok ? ' open' : ''}><summary>${m.suruyor ? 'Çalışıyor' : `${m.adimlar.length} adım`}</summary><ol>${m.adimlar.map((a) => `<li class="${a.d}">${ic(a.d === 'hata' ? 'circle-alert' : a.ik)}<span>${esc(a.ad)}${a.alt ? `<em>${esc(a.alt)}</em>` : ''}</span></li>`).join('')}</ol></details>` : '';
    const du = m.dusunce ? `<details class="dusunce"${m.suruyor && !m.metin ? ' open' : ''}><summary>${ic('brain')}${m.suruyor && !m.metin ? 'Düşünüyor' : 'Düşünme süreci'}</summary><div>${esc(m.suruyor && !m.metin ? m.dusunce.slice(-900) : m.dusunce).replace(/\n/g, '<br>')}</div></details>` : '';
    const uy = m.uyeler ? `<div class="uyeler">${m.uyeler.map((u) => `<details class="${u.d}"${m.suruyor && !m.metin ? ' open' : ''}><summary><b>${esc(u.ad)}</b><span>${esc(modelAd(u.model))}</span></summary><div class="md">${md(u.metin)}</div></details>`).join('')}</div>` : '';
    const g = (m.medya || []).map((x, i) => (x.tur === 'gorsel' ? `<figure class="uretilen"><img data-medya="${x.id}" data-e="buyut" alt="Üretilen görsel"></figure>` : x.tur === 'video' ? `<figure class="uretilen"><video data-medya="${x.id}" controls playsinline loop></video></figure>` : Kart[x.tur] ? Kart[x.tur](x.v, i) : '')).join('');
    const bos = m.suruyor && !m.metin && !m.uyeler ? `<p class="bekliyor"><i></i>${m.adimlar?.length || m.dusunce ? '' : 'Düşünüyor'}</p>` : '';
    const k = !m.suruyor && m.kaynaklar?.length ? `<div class="kaynaklar" aria-label="Kaynaklar">${m.kaynaklar.slice(0, 24).map((x, i) => { let h = x.baslik; try { h = new URL(x.url).hostname.replace(/^www\./, ''); } catch { /* başlık kalsın */ } return `<a href="${esc(guvenliUrl(x.url))}" target="_blank" rel="noopener noreferrer" data-n="${i + 1}"><b>${i + 1}</b><span>${esc(x.baslik)}</span>${/vertexaisearch/.test(h) ? '' : `<em>${esc(h)}</em>`}</a>`; }).join('')}</div>` : '';
    const son = this.s?.mesajlar.at(-1) === m; const v = m.surumler;
    const ara = m.suruyor ? '' : `<div class="ara">${m.metin ? `<button data-e="oku" aria-label="Sesli oku">${ic('volume-2')}</button><button data-e="kopya" aria-label="Kopyala">${ic('copy')}</button>` : ''}${son ? `<button data-e="yenile" aria-label="Yeniden yanıtla">${ic('refresh-cw')}</button>` : ''}${m.metin ? `<button data-e="donustur" aria-label="Dönüştür">${ic('wand-sparkles')}</button><button data-e="paylas" aria-label="Paylaş">${ic('share-2')}</button>` : ''}${v?.length > 1 ? `<button data-e="surum" aria-label="Önceki sürüm">${ic('history')}${v.indexOf(m.metin) + 1}/${v.length}</button>` : ''}<span>${m.serbest ? 'Yapay zeka bağlı değil, açık kaynaklardan derlendi' : m.model ? `${esc(modelAd(m.model))}${m.ms ? `, ${(m.ms / 1000).toFixed(m.ms < 9500 ? 1 : 0).replace('.', ',')} sn` : ''}` : ''}${m.durdu ? ' (durduruldu)' : ''}</span></div>`;
    const o = son && !m.suruyor && m.sorular?.length ? `<div class="devam">${m.sorular.map((q) => `<button data-e="sor">${esc(q)}</button>`).join('')}</div>` : ''; const sb = m.serbest && !m.suruyor ? `<button class="bt ana" data-e="bagla">${ic('plug')}Yapay zekayı ücretsiz bağla</button>` : '';
    return `<i class="yildiz" aria-hidden="true"></i><div class="govde">${ad}${du}${uy}${g}${bos}${m.metin ? `<div class="md">${md(m.metin, { kaynak: m.kaynaklar?.length || 0, akis: m.suruyor })}</div>` : ''}${m.hata ? hataKarti(m) : ''}${k}${ara}${sb}${o}</div>`;
  },
  ciz() {
    const a = $('#mesajlar'); if (!a) return; const b = !this.s.mesajlar.length; document.body.classList.toggle('bos', b);
    a.innerHTML = this.s.mesajlar.map((m) => this.mesajHtml(m)).join(''); this.isle(a); Arayuz.durum(); Arayuz.kureYerlestir(); if (b) Arayuz.karsila();
  },
  tazele(m) {
    const e = $(`#mesajlar [data-id="${m.id}"]`); if (!e) return; const ac = $$('details', e).map((d) => [d.className + ($('summary', d)?.textContent || '').slice(0, 9), d.dataset.el]).filter((x) => x[1]); const kay = $$('pre', e).map((x) => [x.scrollLeft, x.scrollTop]);
    e.className = 'zeka' + (m.suruyor ? ' suruyor' : ''); e.innerHTML = this.zekaIc(m); $$('pre', e).forEach((x, i) => { if (kay[i]) [x.scrollLeft] = kay[i]; if (m.suruyor) x.scrollTop = x.scrollHeight; });
    for (const d of $$('details', e)) { const h = ac.find((x) => x[0] === d.className + ($('summary', d)?.textContent || '').slice(0, 9)); if (h) { d.open = h[1] === '1'; d.dataset.el = h[1]; } }
    this.isle(e, m.suruyor); if (this.enAlt) this.alta(true);
  },
  isle(k, akis) { $$('[data-medya]', k).forEach(async (x) => { const u = await Medya.adres(x.dataset.medya); if (u) x.src = u; else x.replaceWith(el('<span class="ek">Dosya silinmiş</span>')); }); if (!akis) { formulCiz(k); Grafik.hepsi(k); } else $$('.grafik', k).forEach((f) => Grafik.ciz(f)); $$('details>summary', k).forEach((x) => { x.onclick = () => { const d = x.parentNode; d.dataset.el = d.open ? '0' : '1'; }; }); },
  alta(z) { const a = $('#akis'); if (a && (z || this.enAlt)) a.scrollTop = a.scrollHeight; },
  bul(id) { return this.s.mesajlar.find((x) => x.id === id); },
  mdMetni(s) { return `# ${s.baslik || 'Sohbet'}\n\n` + s.mesajlar.map((m) => `**${m.rol === 'ben' ? A.isim || 'Ben' : 'Zekâ'}:**\n\n${m.metin}${m.kaynaklar?.length ? '\n\nKaynaklar:\n' + m.kaynaklar.map((k, i) => `${i + 1}. [${k.baslik}](${k.url})`).join('\n') : ''}`).join('\n\n---\n\n'); },
};
const modelAd = (m) => DUZEY[m] ? 'Claude' : String(m || '').replace(/^.*\//, '').replace(/:free$/, '');
