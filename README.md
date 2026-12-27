# TURBOX-L-TE

Bu depoda iki oyun ve bir yapay zeka uygulaması var. Hepsi tek bir HTML dosyasına derlenir. Oyunlar tarayıcıda internetsiz çalışır ve Android SDK olmadan APK'ya paketlenir.

| Klasör | Oyun |
|---|---|
| `turbox-lite/` | **TURBOX LİTE 1.1**: bloklardan yapılmış bir dünyada hafif bir 3D oyun. 6 dünyası var: Engel Parkuru, Kar Kaçışı, Zemin Çöküyor, Sıcak Patates, Lav Yükseliyor ve Renk Kapışması. Gardırop, evcil hayvanlar, günlük görevler ve müzik de var. Kendi WebGL motoruyla çalışır. |
| `turbox/` | **TURBOX 1.0**: 12 mini oyunlu 2D oyun merkezi. |
| `turbox-ai/` | **TURBOX Zekâ**: internete bağlı yapay zeka uygulaması. Hazır dosya: `turbox-ai/index.html`. |

## Derleme

Her proje kendi klasöründe derlenir:

```
cd turbox-lite
python3 build.py               # dist/index.html: oyunun tamamı tek dosyada, tarayıcıda açılır
python3 android/build_apk.py   # android/build/TURBOX-LITE.apk
```

`turbox/` içinde aynı komutlar `dist/index.html` ve `android/build/TURBOX.apk` dosyalarını üretir.

- APK için Java 17+ ve Pillow gerekir.
- Gerekli jar dosyaları ilk derlemede Maven Central'dan `android/.tools/` içine indirilir. Bu klasör depoya girmez.
- `dist/`, `android/build/` ve `teslim/` derleme çıktısıdır, onlar da depoya girmez.

## TURBOX Zekâ

Sohbet, sesli mod, derin araştırma, konsey, görsel ve film stüdyosu, uygulama atölyesi, besteci ve 29 araç tek sayfada.

- Kurulum istemeden açılır: hazır mod Pollinations'ın anahtarsız ucunu kullanır (ağ başına günde 100 yanıt, 45 saniyede bir görsel, görselde Pollinations imzası).
- claude.ai'de özel sayfa (artifact) olarak açılınca anahtarsız çalışır: sorular bakan kişinin kendi Claude hakkıyla yanıtlanır. Orada dış servislere çıkış yoktur; web araması, çizim ve dosya kaydı platformun `sample` ve `downloads` yetenekleriyle yapılır.
- Daha güçlü modeller için ücretsiz Google Gemini ya da Groq anahtarı, OpenRouter, Pollinations anahtarı, kendi OpenAI uyumlu adresin ya da Puter girişi bağlanır. Puter yalnızca sayfa bir web adresinden açılınca çalışır, dosya olarak açılınca çalışmaz. Topluluk ağı (AI Horde) da anahtarsızdır.
- Anahtarlar yalnızca kullanıcının tarayıcısında saklanır. Koda anahtar yazma, depo herkese açık.
- Kaynak `turbox-ai/src/` içinde. `python3 turbox-ai/build.py` hepsini `turbox-ai/index.html` dosyasında birleştirir. Bu çıktı bilerek depoda durur.
- `node turbox-ai/tests/smoke.js` bütün servisleri taklit ederek uygulamayı baştan sona dener. Hızlı çalıştırmak için dört parçayı aynı anda başlat: `1/4`, `2/4`, `3/4`, `4/4`. PDF ve Word denemesi yalnızca `PDFJS`, `PDF` ve `DOCX` ortam değişkenleri verilirse çalışır.
- Yazı tipleri Kufam ve Onest (SIL OFL 1.1, lisanslar `turbox-ai/assets/` içinde), simgeler Lucide (ISC).

## İmza anahtarı

Anahtar (`android/keystore/turbox.p12`) ve şifresi bu depoda yok, çünkü depo herkese açık. Anahtarı ele geçiren biri, telefonlara bu oyunun güncellemesiymiş gibi görünen APK'lar imzalayabilir.

- İki proje aynı anahtarı kullanır. Anahtar ve şifresi teslim paketinde duruyor: `TURBOX-LITE-kaynak.zip` ve `OKUBENI.md`.
- APK derlemek için anahtarı `android/keystore/turbox.p12` olarak koy ve şifreyi ortam değişkeninde ver:

  ```
  TURBOX_KEYSTORE_PASS='şifre' python3 android/build_apk.py
  ```

- Anahtar yoksa betik o şifreyle yeni bir anahtar üretir. Ama telefonlar yalnızca aynı anahtarla imzalanmış güncellemeleri kabul eder: yeni anahtarla imzalanan APK eski sürümün üstüne kurulmaz.

## Testler

`tests/` klasörlerinde Playwright ile tarayıcıda çalışan testler var. Önce `python3 build.py` çalıştır, sonra örneğin:

```
node turbox-lite/tests/worlds.js           # altı dünyaya girer, oynar, çıkar
node turbox-lite/tests/obby-reach.js 130   # parkurun ilk 130 aşamasının her bölümü geçilebilir mi
node turbox-lite/tests/run-fair.js         # Kar Kaçışı'nda hep geçilecek bir yol kalıyor mu
node turbox-lite/tests/touch.js            # telefon ekranında dokunmatik kontroller
node turbox/tests/smoke.js                 # TURBOX'un 12 oyununu açıp oynar
```

- Ekran görüntüleri `tests/shots/` içine yazılır, depoya girmez.
- Playwright gerekir: `npm install playwright` ve `npx playwright install chromium`.
- `turbox-lite/tests/verify_apk.py` bir APK'nın manifestini, simgelerini ve imzasını gösterir. `androguard` paketi gerekir.

## Yazı tipi

Oyunların `assets/` ve `android/res-src/` içindeki yazı tipi Baloo 2'dir (Ek Type). SIL Open Font License 1.1 ile dağıtılır, lisans metni `assets/OFL.txt` dosyasında.
