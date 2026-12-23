#!/usr/bin/env python3
"""Build TURBOX-LITE.apk (the 3D TURBOX LİTE) without the Android SDK.

Pipeline: dist/index.html -> assets/www/index.html; Java -> javac -> dx -> classes.dex;
manifest + adaptive icon -> binary XML; icons -> PNG; resources.arsc; zip (aligned); apksig v1+v2.

Needs: Java 17+ (javac, keytool) and Pillow. The three jars below come from Maven Central and are
cached in $TURBOX_TOOLS (default android/.tools).

Signing key: android/keystore/turbox.p12, kept out of the repository. Its password is read from
$TURBOX_KEYSTORE_PASS. Updates must be signed with the same key, or phones refuse to install them.
"""
import os, sys, struct, subprocess, zlib, shutil, urllib.request, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import axml, icons  # noqa: E402

PKG = 'com.turbox.lite'
LABEL = 'TURBOX LİTE'
VERSION_CODE, VERSION_NAME = 2, '1.1'
MIN_SDK, TARGET_SDK = 24, 34
TOOLS = os.environ.get('TURBOX_TOOLS', os.path.join(HERE, '.tools'))
OUT = os.path.join(HERE, 'build')
KEYSTORE = os.path.join(HERE, 'keystore', 'turbox.p12')
# the keystore password is never written in the repository: give it in TURBOX_KEYSTORE_PASS
KS_PASS, KS_ALIAS = os.environ.get('TURBOX_KEYSTORE_PASS', ''), 'turbox'
JARS = {
    'android.jar': 'org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar',
    'dx.jar': 'com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar',
    'apksig.jar': 'com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar',
}

ATTR = {  # android.R.attr
    'theme': 0x01010000, 'label': 0x01010001, 'icon': 0x01010002, 'name': 0x01010003, 'exported': 0x01010010,
    'screenOrientation': 0x0101001e, 'configChanges': 0x0101001f, 'drawable': 0x01010199, 'minSdkVersion': 0x0101020c,
    'versionCode': 0x0101021b, 'versionName': 0x0101021c, 'targetSdkVersion': 0x01010270, 'allowBackup': 0x01010280,
    'hardwareAccelerated': 0x010102d3, 'roundIcon': 0x0101052c,
}
THEME_FULLSCREEN = 16974383  # android.R.style.Theme_Material_NoActionBar_Fullscreen
R_DRAWABLE_BG, R_DRAWABLE_FG, R_MIPMAP_ICON = 0x7f010000, 0x7f010001, 0x7f020000


def run(cmd, **kw):
    print('$', ' '.join(cmd) if len(' '.join(cmd)) < 200 else ' '.join(cmd)[:200] + ' ...')
    subprocess.run(cmd, check=True, **kw)


def tool(name):
    path = os.path.join(TOOLS, name)
    if not os.path.exists(path):
        os.makedirs(TOOLS, exist_ok=True)
        url = 'https://repo1.maven.org/maven2/' + JARS[name]
        for i in range(5):
            try:
                print('downloading', url)
                urllib.request.urlretrieve(url, path + '.part')
                os.replace(path + '.part', path)
                break
            except Exception as e:  # Maven Central sometimes answers 429
                print('retry', e)
                time.sleep(3 * (i + 1))
        else:
            sys.exit('could not download ' + url)
    return path


def manifest():
    config_changes = 0x10 | 0x20 | 0x40 | 0x80 | 0x100 | 0x200 | 0x400 | 0x800 | 0x1000 | 0x2000
    tree = ('manifest', [('android:versionCode', VERSION_CODE), ('android:versionName', VERSION_NAME), ('package', PKG)], [
        ('uses-sdk', [('android:minSdkVersion', MIN_SDK), ('android:targetSdkVersion', TARGET_SDK)], []),
        ('uses-permission', [('android:name', 'android.permission.INTERNET')], []),
        ('uses-permission', [('android:name', 'android.permission.VIBRATE')], []),
        ('application', [
            ('android:theme', ('@', THEME_FULLSCREEN)), ('android:label', LABEL), ('android:icon', ('@', R_MIPMAP_ICON)),
            ('android:allowBackup', True), ('android:hardwareAccelerated', True), ('android:roundIcon', ('@', R_MIPMAP_ICON)),
        ], [
            ('activity', [
                # no screenOrientation: the game lays out for both portrait and landscape and follows auto-rotate
                ('android:name', PKG + '.MainActivity'), ('android:exported', True),
                ('android:configChanges', ('hex', config_changes)), ('android:label', LABEL),
            ], [
                ('intent-filter', [], [
                    ('action', [('android:name', 'android.intent.action.MAIN')], []),
                    ('category', [('android:name', 'android.intent.category.LAUNCHER')], []),
                ]),
            ]),
        ]),
    ])
    return axml.Xml(ATTR).encode(tree)


def adaptive_icon():
    tree = ('adaptive-icon', [], [
        ('background', [('android:drawable', ('@', R_DRAWABLE_BG))], []),
        ('foreground', [('android:drawable', ('@', R_DRAWABLE_FG))], []),
    ])
    return axml.Xml(ATTR).encode(tree)


def resources():
    nodpi = axml.config(density=0xFFFF, sdk=4)
    xxxhdpi = axml.config(density=640, sdk=4)
    anydpi26 = axml.config(density=0xFFFE, sdk=26)
    return axml.res_table(0x7f, PKG, [
        ('drawable', [
            ('ic_launcher_bg', {nodpi: 'res/drawable-nodpi-v4/ic_launcher_bg.png'}),
            ('ic_launcher_fg', {nodpi: 'res/drawable-nodpi-v4/ic_launcher_fg.png'}),
        ]),
        ('mipmap', [
            ('ic_launcher', {xxxhdpi: 'res/mipmap-xxxhdpi-v4/ic_launcher.png', anydpi26: 'res/mipmap-anydpi-v26/ic_launcher.xml'}),
        ]),
    ])


def dex():
    cls = os.path.join(OUT, 'classes')
    shutil.rmtree(cls, ignore_errors=True)
    os.makedirs(cls)
    srcs = []
    for d, _, fs in os.walk(os.path.join(HERE, 'src')):
        srcs += [os.path.join(d, f) for f in fs if f.endswith('.java')]
    # --release 8 supplies the java.* API, the Android framework jar supplies android.*
    run(['javac', '-nowarn', '-Xlint:-options', '--release', '8', '-encoding', 'UTF-8',
         '-cp', tool('android.jar'), '-d', cls] + srcs)
    out = os.path.join(OUT, 'classes.dex')
    run(['java', '-cp', tool('dx.jar'), 'com.android.dx.command.Main', '--dex', '--min-sdk-version=' + str(MIN_SDK), '--output=' + out, cls])
    return open(out, 'rb').read()


def zip_apk(path, entries):
    """entries: list of (name, bytes, store). Stored entries are 4-byte aligned like zipalign."""
    f = open(path, 'wb')
    central = b''
    dostime, dosdate = 0, (2026 - 1980) << 9 | 1 << 5 | 1
    for name, data, store in entries:
        nb = name.encode('utf-8')
        crc = zlib.crc32(data) & 0xFFFFFFFF
        if store:
            comp, method = data, 0
        else:
            co = zlib.compressobj(9, zlib.DEFLATED, -15)
            comp, method = co.compress(data) + co.flush(), 8
        off = f.tell()
        extra = b''
        if store:
            base = off + 30 + len(nb)
            pad = (4 - (base + 6) % 4) % 4
            extra = struct.pack('<HHH', 0xD935, 2 + pad, 4) + b'\x00' * pad
        f.write(struct.pack('<IHHHHHIIIHH', 0x04034b50, 20, 0x0800, method, dostime, dosdate, crc, len(comp), len(data), len(nb), len(extra)) + nb + extra)
        if store:
            assert f.tell() % 4 == 0
        f.write(comp)
        central += struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, 20, 20, 0x0800, method, dostime, dosdate, crc, len(comp), len(data), len(nb), 0, 0, 0, 0, 0, off) + nb
    cd_off = f.tell()
    f.write(central)
    f.write(struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, len(entries), len(entries), len(central), cd_off, 0))
    f.close()


def keystore():
    if not KS_PASS:
        sys.exit('Set TURBOX_KEYSTORE_PASS to the keystore password. If android/keystore/turbox.p12 is missing, '
                 'a new key is made with that password, but phones only accept updates signed with the same key.')
    if os.path.exists(KEYSTORE):
        return
    os.makedirs(os.path.dirname(KEYSTORE), exist_ok=True)
    run(['keytool', '-genkeypair', '-keystore', KEYSTORE, '-storetype', 'PKCS12', '-storepass', KS_PASS, '-keypass', KS_PASS,
         '-alias', KS_ALIAS, '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=TURBOX, OU=Games, O=TURBOX, C=TR'])


def sign(unsigned, signed):
    sdir = os.path.join(OUT, 'signer')
    os.makedirs(sdir, exist_ok=True)
    run(['javac', '-nowarn', '-cp', tool('apksig.jar'), '-d', sdir, os.path.join(HERE, 'Sign.java')])
    # apksig 2.3.0 reaches into the JDK's internal X.509/PKCS classes for the v1 (JAR) signature
    exports = []
    for p in ('sun.security.x509', 'sun.security.pkcs', 'sun.security.util'):
        exports += ['--add-exports', 'java.base/' + p + '=ALL-UNNAMED', '--add-opens', 'java.base/' + p + '=ALL-UNNAMED']
    run(['java'] + exports + ['-cp', sdir + os.pathsep + tool('apksig.jar'), 'Sign', KEYSTORE, KS_PASS, KS_ALIAS, unsigned, signed])


def main():
    html = os.path.join(ROOT, 'dist', 'index.html')
    if not os.path.exists(html):
        run([sys.executable, os.path.join(ROOT, 'build.py')])
    os.makedirs(OUT, exist_ok=True)
    ic = os.path.join(OUT, 'icons')
    icons.build(ic)
    rd = lambda p: open(p, 'rb').read()
    entries = [
        ('AndroidManifest.xml', manifest(), False),
        ('classes.dex', dex(), False),
        ('resources.arsc', resources(), True),
        ('res/drawable-nodpi-v4/ic_launcher_bg.png', rd(os.path.join(ic, 'ic_launcher_bg.png')), True),
        ('res/drawable-nodpi-v4/ic_launcher_fg.png', rd(os.path.join(ic, 'ic_launcher_fg.png')), True),
        ('res/mipmap-anydpi-v26/ic_launcher.xml', adaptive_icon(), False),
        ('res/mipmap-xxxhdpi-v4/ic_launcher.png', rd(os.path.join(ic, 'ic_launcher.png')), True),
        ('assets/www/index.html', rd(html), False),
    ]
    unsigned = os.path.join(OUT, 'turbox-lite-unsigned.apk')
    zip_apk(unsigned, entries)
    keystore()
    signed = os.path.join(OUT, 'TURBOX-LITE.apk')
    sign(unsigned, signed)
    print('wrote', signed, os.path.getsize(signed), 'bytes')


if __name__ == '__main__':
    main()
