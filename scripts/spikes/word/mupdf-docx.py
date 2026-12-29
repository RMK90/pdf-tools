"""Lets MuPDF's own writer turn the chosen pages into .docx, one file for each name and set of options.

The browser build of MuPDF leaves this writer out. The wheel of PyMuPDF 2.1 has it, with MuPDF 1.28.6
inside, the version that the site uses. See docs/studies/pdf-to-word.md for how to install it.

Usage: python mupdf-docx.py <list.json> <folder>, where the list is what "files.ts" prints.
"""

import json
import os
import sys

import pymupdf
from pymupdf import mupdf

# "analyse" is the writer's own look for columns. It is off unless asked for.
SETS = {"mupdf": "", "mupdf-analyse": "analyse=yes"}


def write(sample, target, options):
    document = pymupdf.open(sample["file"])
    kind = mupdf.FzDocumentWriter.PathType_DOCX
    writer = mupdf.FzDocumentWriter(target, options, kind)
    for number in sample["pages"]:
        page = document[number - 1].this
        page = page if isinstance(page, mupdf.FzPage) else mupdf.FzPage(page)
        device = writer.fz_begin_page(page.fz_bound_page())
        page.fz_run_page(device, mupdf.FzMatrix(), mupdf.FzCookie())
        writer.fz_end_page()
    writer.fz_close_document_writer()


def main():
    listing, folder = sys.argv[1:3]
    print("PyMuPDF", pymupdf.version[0], "MuPDF", mupdf.FZ_VERSION)
    with open(listing, encoding="utf8") as file:
        samples = json.load(file)
    for name, options in SETS.items():
        os.makedirs(os.path.join(folder, name), exist_ok=True)
        for sample in samples:
            target = os.path.join(folder, name, sample["name"] + ".docx")
            try:
                write(sample, target, options)
                print(name, sample["name"], os.path.getsize(target))
            except Exception as error:  # The study counts what fails.
                print(name, sample["name"], "FAILED", type(error).__name__, str(error)[:120])


main()
