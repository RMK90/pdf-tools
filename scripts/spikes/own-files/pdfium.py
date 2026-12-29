"""The text of every page, as PDFium gives it. Usage: python pdfium.py <file.pdf>..."""

import json
import sys

import pypdfium2

files = {}
for name in sys.argv[1:]:
    document = pypdfium2.PdfDocument(name)
    pages = [page.get_textpage().get_text_range() for page in document]
    files[name] = "\n".join(pages)
print(json.dumps(files))
