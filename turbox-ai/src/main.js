// ---------- Başlangıç ----------
async function basla() {
  temaUygula(); $('#menu-ac').innerHTML = ic('menu'); $('#ust-yeni').innerHTML = ic('plus'); $('#sohbet-menu').innerHTML = ic('ellipsis'); $('#alta-in').innerHTML = ic('arrow-down' in IKON ? 'arrow-down' : 'chevron-down'); $('#ek-ac').innerHTML = ic('plus'); $('#dikte').innerHTML = ic('mic'); $('#gonder').innerHTML = ic('audio-lines');
  Kure.bas(); Arayuz.yanKur(); await DB.ac(); await Sohbet.bas();
  const y = $('#yaz'), akis = $('#akis'); y.value = LS.get('taslak', ''); Arayuz.boy(); Arayuz.durum();
  $('#menu-ac').onclick = () => Arayuz.yanAc(); $('#ust-yeni').onclick = () => Sohbet.yeni(); $('#ust-kure').onclick = () => SesliMod.ac(); $('#sohbet-menu').onclick = (e) => Arayuz.sohbetMenu(e.currentTarget, Sohbet.s); $('#duzey-ac').onclick = (e) => Arayuz.duzeyMenu(e.currentTarget); $('#ek-ac').onclick = (e) => Arayuz.ekMenu(e.currentTarget); $('#dikte').onclick = () => Arayuz.dikte();
  $('#girdi').onsubmit = (e) => { e.preventDefault(); Arayuz.gonder(); }; $('#girdi').onclick = (e) => { if (e.target === e.currentTarget) y.focus(); };
  y.oninput = () => { Arayuz.boy(); Arayuz.durum(); clearTimeout(y.z); y.z = setTimeout(() => LS.set('taslak', y.value.slice(0, 20000)), 400); };
  y.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); if (y.value.trim() || Sohbet.ekler.length) { if (Sohbet.is) bildir('Önce yanıt bitsin ya da durdur.'); else Arayuz.gonder(); } } else if (e.key === 'ArrowUp' && !y.value) { const s = [...Sohbet.s.mesajlar].reverse().find((m) => m.rol === 'ben'); if (s && !Sohbet.is) { e.preventDefault(); y.value = s.metin; Arayuz.boy(); Arayuz.durum(); } } };
  y.onpaste = (e) => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); Ekler.ekle(f); } };
  akis.addEventListener('scroll', () => { Sohbet.enAlt = akis.scrollHeight - akis.scrollTop - akis.clientHeight < 70; $('#alta-in').hidden = Sohbet.enAlt; }, { passive: true }); $('#alta-in').onclick = () => { Sohbet.enAlt = true; akis.scrollTo({ top: akis.scrollHeight, behavior: 'smooth' }); };

  // Sürükle bırak
  let d = 0; const b = $('#birak'); addEventListener('dragenter', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { d++; b.hidden = false; } }); addEventListener('dragleave', () => { if (--d <= 0) { d = 0; b.hidden = true; } }); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); d = 0; b.hidden = true; if (e.dataTransfer?.files.length) Ekler.ekle([...e.dataTransfer.files]); });

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey; if (c && k === 'k') { e.preventDefault(); Palet.ac(); } else if (c && e.shiftKey && k === 'o') { e.preventDefault(); Sohbet.yeni(); } else if (c && e.shiftKey && k === 'v') { e.preventDefault(); SesliMod.ac(); }
    else if (e.key === 'Escape') { if (Menu.kapat() || Pencere.ustKapat()) return; if (SesliMod.k) return SesliMod.kapat(); const t = $('.tam'); if (t) return t.remove(); if (document.body.classList.contains('yan-acik')) return Arayuz.yanKapat(); if (Sohbet.is) Sohbet.durdur(); }
    // Pencere açıkken odak içeride kalır
    else if (e.key === 'Tab') { const p2 = SesliMod.k && !Pencere.yigin.length ? SesliMod.k : Pencere.yigin.at(-1)?.p; if (!p2) return; const l = $$('button,a[href],input,textarea,select,summary,[tabindex="0"]', p2).filter((x) => !x.disabled && x.offsetParent !== null); if (!l.length) return; if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === l.at(-1)) { e.preventDefault(); l[0].focus(); } else if (!p2.contains(document.activeElement)) { e.preventDefault(); l[0].focus(); } }
  });
  addEventListener('popstate', (e) => Arayuz.geri(e)); addEventListener('resize', () => Arayuz.boy());
  addEventListener('online', () => bildir('Bağlantı geri geldi', 'tamam')); addEventListener('offline', () => bildir('İnternet bağlantısı koptu. Sohbetlerin ve araçların bir kısmı çalışmaya devam eder.', 'hata', 5000));
  addEventListener('pointerdown', () => { if (!LS.get('acilis')) { LS.set('acilis', 1); Ses.cal('acilis'); } }, { once: true });
  Hatirlat.bas();
  try { history.replaceState({ v: 'sohbet' }, '', location.href); } catch { /* gömülü sayfa */ } const h = location.hash.slice(1); if (Arayuz.sayfalar[h]) Arayuz.git(h, null, true); else Arayuz.kureYerlestir();
  document.body.classList.add('hazir'); $('#yan').inert = false;

  if (!YEREL && LS.get('puter')) Puter.yukle().then(() => Olay.emit('motor')).catch(() => {}); if (!A.kurulum && !bagliMotorlar().length) setTimeout(() => { if (!Pencere.yigin.length && !SesliMod.k) Kurulum.ac(); }, 1400);
  try { navigator.storage?.persist?.()?.catch(() => {}); } catch { /* yok say */ }
  // Model listesini önden al: ilk yanıt hızlanır, internet kapalıysa da hemen anlaşılır
  if (SAYFADA) ClaudeKopru.bas(); else if (hazirMi('hazir')) Katalog.al('hazir').catch(() => {});
}
// iPhone ana ekranı için simge: dosyada resim taşımadan çizilir
(() => { try { const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'); x.fillStyle = '#120f0e'; x.fillRect(0, 0, 180, 180); const g = x.createLinearGradient(40, 40, 140, 140); g.addColorStop(0, '#f7efe4'); g.addColorStop(0.35, '#cfeae3'); g.addColorStop(0.65, '#f3d3df'); g.addColorStop(1, '#d5dff7'); x.fillStyle = g; x.translate(90, 90); for (let i = 0; i < 2; i++) { x.fillRect(-42, -42, 84, 84); x.rotate(Math.PI / 4); } x.fillStyle = '#39c2b5'; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.fill(); const l = document.createElement('link'); l.rel = 'apple-touch-icon'; l.href = c.toDataURL('image/png'); document.head.append(l); } catch { /* simge şart değil */ } })();
addEventListener('error', (e) => { if (e.message && !/ResizeObserver/.test(e.message)) console.error('Beklenmeyen hata', e.message, e.lineno); });
// Testler ve meraklılar için
window.TZ = { indir, ClaudeKopru, zipYap, svgResim, Kisit, A, DB, Sohbet, Arayuz, Ayarlar, Kurulum, Baglan, Zeka, Katalog, Puter, Web, Tekrar, Beste, Film, Gorsel, Video, Atolye, Muzik, Araclar, ARACLAR, SesliMod, Konus, Dinle, Kure, Ses, Hafiza, Notlar, Hatirlat, Galeri, Medya, Ekler, Palet, Istemler, md, duzMetin, hesapla, kumHavuzu, qrYap, sade, soguma, ayarKaydet, bagliMotorlar, jsonBul, dusunceAyir, TEMA, temaUygula, Pencere };
basla().catch((e) => { console.error(e); document.body.classList.add('hazir'); bildir('Uygulama tam açılamadı: ' + e.message, 'hata', 9000); });
