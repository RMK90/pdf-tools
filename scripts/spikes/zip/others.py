"""Opens what make.ts wrote with pyzipper and with Python's own zipfile: python -I others.py <folder>"""
import pathlib, sys, zipfile
import pyzipper

folder = pathlib.Path(sys.argv[1])
for kind, opener in (("none", zipfile.ZipFile), ("weak", zipfile.ZipFile), ("strong", pyzipper.AESZipFile)):
    with opener(folder / f"{kind}.zip") as z:
        if kind != "none":
            z.setpassword(b"Open-Sesame 7!")
        assert z.testzip() is None
        print(kind, opener.__module__, [(ascii(i.filename), i.file_size, len(z.read(i)), i.date_time) for i in z.infolist()])
