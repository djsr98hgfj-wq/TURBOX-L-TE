// ---------- Markdown: güvenli (önce kaçış, sonra biçim), tablo, liste, kod, formül ----------
const DOSYA_AD = { html: 'index.html', htm: 'index.html', css: 'style.css', js: 'script.js', javascript: 'script.js', ts: 'script.ts', typescript: 'script.ts', jsx: 'App.jsx', tsx: 'App.tsx', py: 'main.py', python: 'main.py', json: 'veri.json', sql: 'sorgu.sql', sh: 'betik.sh', bash: 'betik.sh', java: 'Main.java', kt: 'Main.kt', c: 'main.c', cpp: 'main.cpp', cs: 'Program.cs', php: 'index.php', md: 'belge.md', markdown: 'belge.md', svg: 'gorsel.svg', xml: 'veri.xml', yaml: 'ayar.yaml', yml: 'ayar.yml', csv: 'tablo.csv', lua: 'script.lua', go: 'main.go', rs: 'main.rs', rust: 'main.rs', swift: 'main.swift', rb: 'main.rb' };
const guvenliUrl = (u) => { const s = String(u).trim(); return /^(https?:|mailto:)/i.test(s) ? s : ''; };

const Kod = {
  bloklar: [],
  anahtar: /\b(?:abstract|as|async|await|bool|boolean|break|byte|case|catch|char|class|const|continue|def|default|del|do|double|elif|else|end|enum|except|export|extends|false|final|finally|float|fn|for|from|func|function|global|if|implements|import|in|instanceof|int|interface|is|lambda|let|local|long|match|mod|mut|namespace|new|nil|none|None|not|null|or|and|package|pass|private|protected|pub|public|raise|return|self|short|static|string|struct|super|switch|then|this|throw|throws|true|True|False|try|type|typeof|undefined|unsigned|use|using|var|void|while|with|yield|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE|JOIN|ORDER|GROUP|BY|VALUES|INTO|LIMIT|AND|OR|NOT)\b/,
  renk(kod, dil) {
    if (kod.length > 60000) return esc(kod);
    const d = (dil || '').toLowerCase();
    if (/^(html?|xml|svg|vue)$/.test(d)) return this.isaret(kod);
    if (d === 'css') return this.parcala(kod, /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[0-9a-fA-F]{3,8}\b|-?\b\d[\d.]*(?:px|rem|em|%|vh|vw|s|ms|deg|fr)?\b)|(@[\w-]+|[\w-]+(?=\s*:))/g);
    const yorum = /^(py|python|sh|bash|yaml|yml|rb|ruby|toml)$/.test(d) ? '#[^\\n]*' : /^(sql|lua)$/.test(d) ? '--[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
    return this.parcala(kod, new RegExp(`(${yorum})|("""[\\s\\S]*?"""|"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d[\\d_.]*(?:e[+-]?\\d+)?\\b|\\b0x[\\da-f]+\\b)|(${this.anahtar.source})`, 'g'));
  },
  parcala(kod, re) {
    let c = '', s = 0;
    for (const m of kod.matchAll(re)) { const k = m[1] ? 'k-y' : m[2] ? 'k-m' : m[3] ? 'k-s' : 'k-a'; c += esc(kod.slice(s, m.index)) + `<i class="${k}">${esc(m[0])}</i>`; s = m.index + m[0].length; }
    return c + esc(kod.slice(s));
  },
  isaret(kod) {
    let c = '', s = 0;
    for (const m of kod.matchAll(/(<!-{2}[\s\S]*?-->)|(<\/?[a-zA-Z][\w:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)(\/?>)/g)) {
      c += esc(kod.slice(s, m.index));
      c += m[1] ? `<i class="k-y">${esc(m[1])}</i>` : `<i class="k-a">${esc(m[2])}</i>` + this.parcala(m[3], /($^)|("[^"]*"|'[^']*')|($^)|([\w:@.-]+(?==))/g) + `<i class="k-a">${esc(m[4])}</i>`;
      s = m.index + m[0].length;
    }
    return c + esc(kod.slice(s));
  },
};

function kodKutusu(kod, bilgi, acik) {
  const p = bilgi.trim().split(/\s+/); const dil = (p[0] || '').toLowerCase().replace(/[^\w+#-]/g, '');
  const ad = (p.slice(1).join(' ').match(/[\w.-]+\.\w+/) || [])[0] || DOSYA_AD[dil] || 'dosya.txt';
  const i = Kod.bloklar.push({ kod, dil, ad }) - 1;
  if (Kod.bloklar.length > 4000) Kod.bloklar.fill(null, 0, 2000);
  const oniz = /^(html?|svg)$/.test(dil), cal = /^(js|javascript)$/.test(dil);
  return `<figure class="kod" data-kod="${i}"><figcaption><b>${esc(ad)}</b><span>${kod.split('\n').length} satır</span>${acik ? '<span class="yaziyor">yazılıyor</span>' : `${oniz ? `<button data-e="kod-ac">${ic('eye')}Önizle</button>` : ''}${cal ? `<button data-e="kod-cal">${ic('play')}Çalıştır</button>` : ''}<button data-e="kod-indir">${ic('download')}İndir</button><button data-e="kod-kopya">${ic('copy')}Kopyala</button>`}</figcaption><pre tabindex="0"><code>${Kod.renk(kod, dil)}</code></pre></figure>`;
}

function satirIci(s, kaynakSay = 0) {
  const sakla = [];
  const koy = (h) => `\u0001${sakla.push(h) - 1}\u0002`;
  let t = String(s).replace(/[\u0001\u0002]/g, '');
  t = t.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (_, a, k) => koy(`<code>${esc(k.trim())}</code>`));
  t = t.replace(/\\\((.+?)\\\)|\$(?=\S)([^$\n]*?[\\^_=+{}][^$\n]*?\S|[a-zA-Z])\$(?!\d)/g, (_, a, b) => koy(`<span class="frm" data-f="${esc(a || b)}">${esc(a || b)}</span>`));
  t = t.replace(/\\([\\`*_{}[\]()#+\-.!|~$])/g, (_, k) => koy(esc(k)));
  // Uzak görseller kendiliğinden yüklenmez: okunan bir sayfa gizlice veri sızdıramasın
  t = t.replace(/!\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)/g, (_, a, u) => { const g = guvenliUrl(u); return g ? koy(`<a class="kaynak" href="${esc(g)}" target="_blank" rel="noopener noreferrer">${ic('image')}${esc(a || 'Görseli aç')}</a>`) : koy(esc(a)); });
  t = t.replace(/\[([^\]]+)\]\((\S+?)(?:\s+"[^"]*")?\)/g, (_, a, u) => { const g = guvenliUrl(u); return g ? koy(`<a href="${esc(g)}" target="_blank" rel="noopener noreferrer">${esc(a.replace(/\*\*/g, ''))}</a>`) : esc(a); });
  t = t.replace(/https?:\/\/[^\s<>"'\u0001)\]]+[^\s<>"'\u0001)\].,;:!?]/g, (u) => { let g = u; try { const x = new URL(u); g = x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.slice(0, 28) + (x.pathname.length > 28 ? '…' : '') : ''); } catch { /* ham göster */ } return koy(`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(g)}</a>`); });
  t = esc(t);
  if (kaynakSay) t = t.replace(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g, (h, l) => l.split(',').map((n) => (+n >= 1 && +n <= kaynakSay ? `<button class="atif" data-e="atif" data-n="${+n}" aria-label="Kaynak ${+n}">${+n}</button>` : '')).join('') || h);
  t = t.replace(/\*\*\*([^*]+)\*\*\*/g, '<b><em>$1</em></b>').replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>').replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1<em>$2</em>').replace(/(^|[^\w])__([^_]+)__(?!\w)/g, '$1<b>$2</b>').replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>').replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/==([^=\n]+)==/g, '<mark>$1</mark>');
  t = t.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
  for (let i = 0; i < 3 && t.includes('\u0001'); i++) t = t.replace(/\u0001(\d+)\u0002/g, (_, n) => sakla[+n]);
  return t;
}

function md(metin, { kaynak = 0, akis = false } = {}) {
  const s = String(metin || '').replace(/\r/g, '').split('\n');
  const y = (t) => satirIci(t, kaynak);
  let i = 0;
  const madde = /^(\s*)([-*+•]|\d{1,3}[.)])\s+(.*)$/;
  function liste(girinti) {
    const sirali = /\d/.test(s[i].match(madde)[2]); const bas = parseInt(s[i].match(madde)[2], 10);
    let h = '';
    while (i < s.length) {
      const m = s[i].match(madde);
      if (!m || m[1].length < girinti) break;
      if (m[1].length > girinti + 1) { h = h.replace(/<\/li>$/, '') + liste(m[1].length) + '</li>'; continue; }
      if (/\d/.test(m[2]) !== sirali) break;
      let t = m[3]; i++;
      while (i < s.length && s[i].trim() && !madde.test(s[i]) && /^\s{2,}/.test(s[i]) && !/^\s*```/.test(s[i])) t += '\n' + s[i++].trim();
      const g = t.match(/^\[([ xX])\]\s+([\s\S]*)/);
      h += g ? `<li class="gorev${g[1] === ' ' ? '' : ' bitti'}">${ic(g[1] === ' ' ? 'square' : 'check')}<span>${y(g[2])}</span></li>` : `<li>${y(t).replace(/\n/g, '<br>')}</li>`;
      if (/^\s*```/.test(s[i] || '') && /^\s+/.test(s[i])) h = h.replace(/<\/li>$/, '') + kod() + '</li>';
      let b = i; while (b < s.length && !s[b].trim()) b++;
      if (b > i && b < s.length && madde.test(s[b]) && s[b].match(madde)[1].length >= girinti && /\d/.test(s[b].match(madde)[2]) === (s[b].match(madde)[1].length > girinti + 1 ? /\d/.test(s[b].match(madde)[2]) : sirali)) i = b;
    }
    return sirali ? `<ol${bas > 1 ? ` start="${bas}"` : ''}>${h}</ol>` : `<ul>${h}</ul>`;
  }
  function kod() {
    const m = s[i].match(/^(\s*)(`{3,}|~{3,})(.*)$/); const k = []; i++;
    let kapali = false;
    while (i < s.length) { if (s[i].trim().startsWith(m[2]) && /^[`~]+$/.test(s[i].trim())) { kapali = true; i++; break; } k.push(s[i].startsWith(m[1]) ? s[i].slice(m[1].length) : s[i]); i++; }
    return kodKutusu(k.join('\n'), m[3], akis && !kapali);
  }
  let c = '';
  while (i < s.length) {
    const l = s[i]; let m;
    if (!l.trim()) { i++; continue; }
    if (/^\s*(`{3,}|~{3,})/.test(l)) { c += kod(); continue; }
    if ((m = l.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/))) { const n = Math.min(6, m[1].length + 1); c += `<h${n}>${y(m[2])}</h${n}>`; i++; continue; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { c += '<hr>'; i++; continue; }
    if (/^\s*(\$\$|\\\[)/.test(l)) { let t = l.replace(/^\s*(\$\$|\\\[)/, ''); i++; while (!/(\$\$|\\\])\s*$/.test(t) && i < s.length) t += '\n' + s[i++]; t = t.replace(/(\$\$|\\\])\s*$/, '').trim(); c += `<div class="frm blok" data-f="${esc(t)}">${esc(t)}</div>`; continue; }
    if (/^\s*>/.test(l)) { const k = []; while (i < s.length && /^\s*>/.test(s[i])) k.push(s[i++].replace(/^\s*>\s?/, '')); c += `<blockquote>${md(k.join('\n'), { kaynak })}</blockquote>`; continue; }
    if (l.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(s[i + 1] || '') && s[i + 1].includes('|')) {
      const h = (r) => r.trim().replace(/^\||\|$/g, '').replace(/\\\|/g, '\u0002').split('|').map((x) => x.replace(/\u0002/g, '\\|').trim());
      const b = h(l), a = h(s[i + 1]).map((x) => (/^:.*:$/.test(x) ? 'center' : /:$/.test(x) ? 'right' : '')); i += 2;
      let t = ''; while (i < s.length && s[i].includes('|') && s[i].trim()) { const r = h(s[i++]); t += `<tr>${b.map((_, k) => `<td${a[k] ? ` style="text-align:${a[k]}"` : ''}>${y(r[k] || '')}</td>`).join('')}</tr>`; }
      c += `<div class="tablo" tabindex="0"><table><thead><tr>${b.map((x, k) => `<th${a[k] ? ` style="text-align:${a[k]}"` : ''}>${y(x)}</th>`).join('')}</tr></thead><tbody>${t}</tbody></table></div>`; continue;
    }
    if (madde.test(l)) { const once = i; c += liste(l.match(madde)[1].length); if (i === once) i++; continue; }
    const p = [];
    while (i < s.length && s[i].trim() && !/^\s*(`{3,}|~{3,}|>|#{1,6}\s|\$\$)/.test(s[i]) && !(p.length && madde.test(s[i])) && !(p.length && s[i].includes('|') && /^\s*\|?\s*:?-{2,}/.test(s[i + 1] || ''))) p.push(s[i++]);
    if (!p.length) p.push(s[i++]);
    c += `<p>${y(p.join('\n')).replace(/\n/g, '<br>')}</p>`;
  }
  return c;
}

// Sesli okuma için düz metin
const duzMetin = (t) => String(t || '').replace(/```[\s\S]*?(```|$)/g, ' (kod ekranda) ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/\[\d+(?:\s*,\s*\d+)*\]/g, '').replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, '').replace(/\|/g, ', ').replace(/^#+\s*/gm, '').replace(/^\s*[-*+]\s+/gm, '').replace(/[*_`~#>]/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/[ \t]+/g, ' ').trim();

// Formül varsa KaTeX'i bir kez yükler
let katexSoz = null;
function formulCiz(kok) {
  const f = $$('.frm:not([data-ok])', kok); if (!f.length) return;
  katexSoz ||= new Promise((ok, no) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'; document.head.append(l);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js'; s.onload = ok; s.onerror = () => { katexSoz = null; no(); }; document.head.append(s);
  });
  katexSoz.then(() => f.forEach((x) => { x.dataset.ok = 1; try { window.katex.render(x.dataset.f, x, { displayMode: x.classList.contains('blok'), throwOnError: false }); } catch { /* ham kalsın */ } })).catch(() => {});
}
