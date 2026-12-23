from loguru import logger; logger.remove()
import sys, zipfile, struct
from androguard.core.apk import APK
from androguard.core.axml import AXMLPrinter, ARSCParser
from androguard.core.dex import DEX
path = sys.argv[1]
a = APK(path)
print('package', a.get_package(), 'versionCode', a.get_androidversion_code(), 'versionName', a.get_androidversion_name())
print('min/target', a.get_min_sdk_version(), a.get_target_sdk_version())
print('main activity', a.get_main_activity(), 'activities', a.get_activities())
print('permissions', a.get_permissions())
print('app name', a.get_app_name())
print('icon', a.get_app_icon(), a.get_app_icon(max_dpi=65536))
print('is_valid', a.is_valid_APK(), 'signed v2', a.is_signed_v2(), 'v1', a.is_signed_v1())
print(AXMLPrinter(a.get_file('AndroidManifest.xml')).get_xml().decode())
print(AXMLPrinter(a.get_file('res/mipmap-anydpi-v26/ic_launcher.xml')).get_xml().decode())
arsc = a.get_android_resources()
for rid in (0x7f010000, 0x7f010001, 0x7f020000):
    print(hex(rid), arsc.get_resource_xml_name(rid), [(str(c.get_config_name_friendly()) if hasattr(c,'get_config_name_friendly') else c, v) for c, v in arsc.get_res_configs(rid)])
d = DEX(a.get_dex())
for c in d.get_classes():
    print('class', c.get_name(), 'super', c.get_superclassname(), [m.get_name() for m in c.get_methods()])
z = zipfile.ZipFile(path)
with open(path, 'rb') as f:
    for zi in z.infolist():
        f.seek(zi.header_offset); h = f.read(30)
        n, e = struct.unpack('<HH', h[26:30])
        off = zi.header_offset + 30 + n + e
        print('%-45s %s size=%7d data_off=%7d %s' % (zi.filename, 'STORED' if zi.compress_type == 0 else 'DEFL  ', zi.file_size, off, 'aligned' if off % 4 == 0 else ('UNALIGNED' if zi.compress_type == 0 else '')))
