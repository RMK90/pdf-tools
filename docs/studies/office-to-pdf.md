# Word, Excel and PowerPoint to PDF in the browser (S38)

First version, being improved. Question: can these files become PDFs inside the browser, in our frame, without any header that breaks ads, and well enough in Arabic?

**Answer so far:** yes, in two ways. LibreOffice runs unchanged in our sandboxed frame in Chromium with one new header on the frame alone, and as a page of its own in Firefox and WebKit. A small converter in plain JavaScript, Reamkit, does the same five files in all three browsers with the headers of today.
