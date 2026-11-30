import zipfile, struct, sys
src, dst = sys.argv[1:3]
zi = zipfile.ZipFile(src)
out = zipfile.ZipFile(dst, "w")
f = out.fp
for info in zi.infolist():
    data = zi.read(info.filename)
    ni = zipfile.ZipInfo(info.filename, date_time=(2024,1,1,0,0,0))
    stored = info.filename == "resources.arsc" or info.filename.endswith(".so") or True
    ni.compress_type = zipfile.ZIP_STORED if info.filename in ("resources.arsc",) else zipfile.ZIP_DEFLATED
    if ni.compress_type == zipfile.ZIP_STORED:
        off = f.tell() + 30 + len(ni.filename.encode())
        pad = (-off) % 4
        if pad: ni.extra = struct.pack("<HH", 0xD935, pad) + b"\0"*pad
    out.writestr(ni, data)
out.close()
