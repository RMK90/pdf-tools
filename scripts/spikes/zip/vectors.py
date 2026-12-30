"""Records small ZIP files that other programs wrote, for the tests of the reader. No ZIP is committed.

usage: python -I vectors.py <new empty folder> > packages/pdf-core/src/zip/recorded.ts
Needs pyzipper (MIT) in a virtual environment, and 7z on the path.
"""
import base64, io, pathlib, subprocess, sys, zipfile
import pyzipper

folder = pathlib.Path(sys.argv[1])
TEXT = b"hello hello hello hello hello hello\n"
ARABIC = "\u062e\u0637\u0627\u0628.txt"
PASSWORD = "sesame"
made = {}


def with_pyzipper(bits):
    out = io.BytesIO()
    with pyzipper.AESZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, encryption=pyzipper.WZ_AES) as z:
        z.setpassword(PASSWORD.encode())
        z.setencryption(pyzipper.WZ_AES, nbits=bits)
        z.writestr(ARABIC, TEXT)
    return out.getvalue()


def with_7zip(kind):
    (folder / ARABIC).write_bytes(TEXT)
    name = folder / f"{kind}.zip"
    subprocess.run(
        ["7z", "a", "-tzip", f"-p{PASSWORD}", f"-mem={kind}", str(name), str(folder / ARABIC)],
        check=True, stdout=subprocess.DEVNULL)
    return name.read_bytes()


class Stream(io.RawIOBase):
    """Cannot go back, so the sizes stand behind the file."""
    def __init__(self): self.all = b""
    def writable(self): return True
    def write(self, data): self.all += bytes(data); return len(data)


def streamed():
    out = Stream()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("letter.txt", TEXT)
    return out.all


def wide():
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        with z.open(zipfile.ZipInfo("letter.txt"), "w", force_zip64=True) as f:
            f.write(TEXT)
    return out.getvalue()


def old_name(codepage):
    """Python writes such names in UTF-8, so a name of as many letters stands in for it."""
    raw = ARABIC.encode(codepage)
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        z.writestr("x" * len(raw), TEXT)
    return out.getvalue().replace(b"x" * len(raw), raw)


made["pyzipper256"] = with_pyzipper(256)
made["pyzipper128"] = with_pyzipper(128)
made["sevenZipStrong"] = with_7zip("AES256")
made["sevenZipWeak"] = with_7zip("ZipCrypto")
made["streamed"] = streamed()
made["wide"] = wide()
made["arabicWindows"] = old_name("cp1256")
made["arabicDos"] = old_name("cp720")

print("/** Written by other programs, see scripts/spikes/zip/vectors.py. For the tests alone. */")
print("export const recorded = {")
for name, data in made.items():
    print(f"  {name}:\n    '{base64.b64encode(data).decode()}',")
print("} as const;")
