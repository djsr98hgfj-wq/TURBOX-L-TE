"""Tiny encoders for Android's binary XML (AXML) and resource table (resources.arsc).

Only what a one-activity WebView app needs: elements with attributes (strings, ints, bools,
references), and a resource table with file-based entries in a few configurations.
"""
import struct

ANDROID_NS = 'http://schemas.android.com/apk/res/android'

# value types (Res_value::dataType)
T_REF, T_STRING, T_INT_DEC, T_INT_HEX, T_BOOL = 0x01, 0x03, 0x10, 0x11, 0x12


def _align4(b):
    return b + b'\x00' * ((4 - len(b) % 4) % 4)


def string_pool(strings, utf8=False):
    """ResStringPool chunk."""
    offs, data = [], b''
    for s in strings:
        offs.append(len(data))
        if utf8:
            u = s.encode('utf-8')
            def ln(n):
                return bytes([n]) if n < 0x80 else bytes([0x80 | (n >> 8), n & 0xFF])
            data += ln(len(s)) + ln(len(u)) + u + b'\x00'
        else:
            u = s.encode('utf-16-le')
            n = len(u) // 2
            data += (struct.pack('<H', n) if n < 0x8000 else struct.pack('<HH', 0x8000 | (n >> 16), n & 0xFFFF)) + u + b'\x00\x00'
    data = _align4(data)
    hdr = 28
    strings_start = hdr + 4 * len(strings)
    size = strings_start + len(data)
    flags = 0x100 if utf8 else 0
    out = struct.pack('<HHIIIIII', 0x0001, hdr, size, len(strings), 0, flags, strings_start, 0)
    out += b''.join(struct.pack('<I', o) for o in offs) + data
    return out


class Xml:
    """Build an AXML document. Attributes: (name, value) where value is str|int|bool|('@', resid)|('hex', n)."""

    def __init__(self, attr_ids):
        self.attr_ids = attr_ids  # android attribute name -> resource id

    def encode(self, root):
        # collect strings: android attrs with ids first (resource map), then everything else
        res_names, other = [], []

        def walk(el):
            tag, attrs, kids = el
            for (name, val) in attrs:
                if name.startswith('android:'):
                    n = name[8:]
                    if n not in res_names:
                        res_names.append(n)
                else:
                    if name not in other:
                        other.append(name)
                if isinstance(val, str) and val not in other:
                    other.append(val)
            if tag not in other:
                other.append(tag)
            for k in kids:
                walk(k)
        walk(root)
        res_names.sort(key=lambda n: self.attr_ids[n])
        for s in ('android', ANDROID_NS):
            if s not in other:
                other.append(s)
        strings = res_names + [s for s in other if s not in res_names]
        idx = {s: i for i, s in enumerate(strings)}

        chunks = []
        rmap = b''.join(struct.pack('<I', self.attr_ids[n]) for n in res_names)
        chunks.append(struct.pack('<HHI', 0x0180, 8, 8 + len(rmap)) + rmap)
        line = [1]

        def node(typ, body):
            # ResXMLTree_node: header(8) + lineNumber + comment
            return struct.pack('<HHIII', typ, 16, 16 + len(body), line[0], 0xFFFFFFFF) + body

        chunks.append(node(0x0100, struct.pack('<II', idx['android'], idx[ANDROID_NS])))

        def el(e):
            tag, attrs, kids = e
            enc = []
            for (name, val) in attrs:
                if name.startswith('android:'):
                    ns, nm, rid = idx[ANDROID_NS], idx[name[8:]], self.attr_ids[name[8:]]
                else:
                    ns, nm, rid = 0xFFFFFFFF, idx[name], 0xFFFFFFFF
                if isinstance(val, bool):
                    raw, typ, data = 0xFFFFFFFF, T_BOOL, 0xFFFFFFFF if val else 0
                elif isinstance(val, int):
                    raw, typ, data = 0xFFFFFFFF, T_INT_DEC, val & 0xFFFFFFFF
                elif isinstance(val, tuple) and val[0] == '@':
                    raw, typ, data = 0xFFFFFFFF, T_REF, val[1]
                elif isinstance(val, tuple) and val[0] == 'hex':
                    raw, typ, data = 0xFFFFFFFF, T_INT_HEX, val[1]
                else:
                    raw, typ, data = idx[val], T_STRING, idx[val]
                enc.append((rid, struct.pack('<IIIHBBI', ns, nm, raw, 8, 0, typ, data)))
            enc.sort(key=lambda a: a[0])  # aapt orders attributes by resource id
            body = struct.pack('<IIHHHHHH', 0xFFFFFFFF, idx[tag], 20, 20, len(enc), 0, 0, 0)
            body += b''.join(a[1] for a in enc)
            line[0] += 1
            chunks.append(node(0x0102, body))
            for k in kids:
                el(k)
            line[0] += 1
            chunks.append(node(0x0103, struct.pack('<II', 0xFFFFFFFF, idx[tag])))

        el(root)
        chunks.append(node(0x0101, struct.pack('<II', idx['android'], idx[ANDROID_NS])))
        body = string_pool(strings) + b''.join(chunks)
        return struct.pack('<HHI', 0x0003, 8, 8 + len(body)) + body


def config(density=0, sdk=0):
    """ResTable_config, 64 bytes (size field included)."""
    c = bytearray(64)
    struct.pack_into('<I', c, 0, 64)
    # imsi(4) locale(4) screenType: orientation(1) touchscreen(1) density(2)
    struct.pack_into('<H', c, 14, density)
    # input(4) screenSize(4) version: sdkVersion(2) minorVersion(2)
    struct.pack_into('<H', c, 24, sdk)
    return bytes(c)


def res_table(package_id, package_name, types):
    """types: list of (type_name, [ (entry_name, { config_bytes: 'res/path' }) ])  — file entries only."""
    values = []
    for _, entries in types:
        for _, cfgs in entries:
            for path in cfgs.values():
                if path not in values:
                    values.append(path)
    vidx = {v: i for i, v in enumerate(values)}
    type_names = [t for t, _ in types]
    key_names = []
    for _, entries in types:
        for name, _ in entries:
            if name not in key_names:
                key_names.append(name)
    kidx = {k: i for i, k in enumerate(key_names)}

    body = b''
    for ti, (tname, entries) in enumerate(types):
        tid = ti + 1
        configs = []
        for _, cfgs in entries:
            for c in cfgs:
                if c not in configs:
                    configs.append(c)
        # typeSpec: which config axes vary per entry
        flags = []
        for _, cfgs in entries:
            f = 0
            keys = list(cfgs)
            if any(struct.unpack_from('<H', k, 14)[0] for k in keys) and len(keys) > 1:
                f |= 0x0100  # CONFIG_DENSITY
            if any(struct.unpack_from('<H', k, 24)[0] for k in keys) and len(keys) > 1:
                f |= 0x0400  # CONFIG_VERSION
            flags.append(f)
        spec = struct.pack('<HHIBBHI', 0x0202, 16, 16 + 4 * len(entries), tid, 0, 0, len(entries)) + b''.join(struct.pack('<I', f) for f in flags)
        body += spec
        for c in configs:
            offsets, data = [], b''
            for name, cfgs in entries:
                if c in cfgs:
                    offsets.append(len(data))
                    data += struct.pack('<HHI', 8, 0, kidx[name]) + struct.pack('<HBBI', 8, 0, T_STRING, vidx[cfgs[c]])
                else:
                    offsets.append(0xFFFFFFFF)
            hdr = 20 + len(c)
            entries_start = hdr + 4 * len(entries)
            chunk = struct.pack('<HHIBBHII', 0x0201, hdr, entries_start + len(data), tid, 0, 0, len(entries), entries_start) + c
            chunk += b''.join(struct.pack('<I', o) for o in offsets) + data
            body += chunk

    tpool = string_pool(type_names)
    kpool = string_pool(key_names)
    name16 = package_name.encode('utf-16-le')[:254]
    name16 += b'\x00' * (256 - len(name16))
    phdr = 288
    pkg = struct.pack('<HHII', 0x0200, phdr, 0, package_id) + name16
    pkg += struct.pack('<IIIII', phdr, len(type_names), phdr + len(tpool), len(key_names), 0)
    assert len(pkg) == phdr, len(pkg)
    pkg += tpool + kpool + body
    pkg = pkg[:4] + struct.pack('<I', len(pkg)) + pkg[8:]
    gpool = string_pool(values, utf8=True)
    out = struct.pack('<HHII', 0x0002, 12, 12 + len(gpool) + len(pkg), 1) + gpool + pkg
    return out
