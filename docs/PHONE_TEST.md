# Testing on a phone

This is a check by hand of the staging site on a real phone. It takes about 20 minutes per phone.
The automatic tests cover desktop browsers only, so what you see on a phone is new information.

Staging is a test copy. Search engines are told to stay away, and nothing on it is final.

## What you need

- A phone, charged, on Wi-Fi.
- Test files on the phone. Use the five files from `pdf-tools-phone-test-files` in your Documents
  folder: send them to yourself, or copy them over with a cable. They are made up and hold nothing
  private. If they are gone, ask Claude Code to make them again.
  - `small-1.pdf` (3 pages) and `small-2.pdf` (5 pages)
  - `protected-password-secret.pdf`, which needs the password `secret` to open
  - `limits-but-no-password.pdf`, which opens without a password but has limits on copying set by
    its author
  - `large-55mb.pdf` (55 MB, 200 pages)
- Something to write on.

## The addresses

- English: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/merge-pdf/
- Arabic: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/دمج-ملفات-pdf/

## What to try

Do the whole list in English, then the whole list again in Arabic. In Arabic the page should read
from right to left, with the buttons and the list mirrored.

1. **Open the page.** Does it look right, with nothing cut off or overlapping? The top of the page,
   with the name of the tool, is dark. The rest is light, or dark when the phone is in dark mode.
2. **Pick files.** Tap "Choose files" ("اختر الملفات") and pick `small-1.pdf` and `small-2.pdf`.
   Both should appear in the list with their page counts.
3. **Reorder.** Use the arrows to move the second file to the top. Then remove one file with its
   remove button and add it again with "Add more files".
4. **Merge.** Tap "Merge files" ("ادمج الملفات"). You should see "Your merged file is ready."
5. **Download.** Tap the download button. Open the file in the phone's PDF viewer. It should have
   8 pages, in the order you chose.
6. **Password-protected file.** Tap "Start again", then pick `protected-password-secret.pdf` and
   `small-1.pdf`. The page should ask for a password. Try a wrong one first, then `secret`. Merge
   and download.
7. **File with limits but no password.** Start again, pick `limits-but-no-password.pdf` and
   `small-1.pdf`. It should merge with no question asked.
8. **Large file.** Start again, pick `large-55mb.pdf` and `small-1.pdf`. Merge and download. Note
   roughly how long it took. On a phone, a warning that the files are a lot for the device appears
   only above 60 MB, so no warning is expected here.
9. **Cancel.** Start the large merge again and tap "Cancel" while it works. Your files should still
   be there. Merge again: it should work.
10. **Rotate the phone** while files are in the list, and again on the result. Nothing should be
    lost or cut off.
11. **Dark mode.** Switch the phone to dark mode and look at the page again. Is all text readable?
    The tool and the page around it should look like one piece, not like two.
12. **Language switch.** Use the language link at the top. It should lead to the same page in the
    other language.

## The home page

Do this in both languages: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/ and the
same with `/ar/`.

- **Look.** The menu at the top may take two lines. Nothing should be cut off, and each group of
  tools has its own colour.
- **Search.** Tap "Find a tool" and type `200`. The list below should shrink to the tools that fit, and a
  line says how many. Then type nonsense: a line says that nothing was found. Clear the field, and
  all tools are back.
- **Search in Arabic.** Type `كلمه` without the dots of the last letter, then `ضغط`. Tools should be found
  for both.
- **Zoom.** The page must not zoom in by itself when you tap the search field.

## The tools for pages

Then try the five tools for the pages of one file, in English and once in Arabic. Each starts from
the home page: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/

13. **Split.** Open "Split a PDF" and pick `large-55mb.pdf`. Scroll the pages to the end: small
    pictures should follow quickly, with numbers in their place for a moment. Scroll back up and
    tap pages 1, 2 and 3: each gets a coloured frame with the number 1. Tap "Add another file"
    ("أضف ملفًا آخر"), then tap pages 4 and 5: they get the number 2, in another colour. Below the
    pages, a line names the pages in no file; tap "Put the rest in a new file". In the list of
    files, type `10-12` in the field of file 2 and tap elsewhere: pages 10 to 12 join file 2.
    Tap "Undo" and "Redo". Split, then download one file, and "Download all" as a ZIP.
14. **Split, quick start.** Start again with `small-2.pdf`. Set "Pages in each file" to 2 and tap
    "Every few pages": three files. Tap the row of file 1, then tap page 3: it moves into file 1.
    Tap "One file per page": five files. Split and download all.
    Then start again with `large-55mb.pdf`. Set "Largest size of a file (MB)" to 10 and tap "By file size"
    ("حسب حجم الملف"). It counts for a moment, then the list shows several files. Split and download
    one: the phone should show it as 10 MB or less. Note roughly how long the counting took.
15. **Extract.** Open "Extract pages from a PDF" with `small-2.pdf`. Tap pages 2 and 4. Extract and
    download: the file should have those two pages.
16. **Delete.** Open "Delete pages from a PDF" with `small-2.pdf`. Tap page 1: it should say it
    will be deleted. Delete and download: 4 pages are left.
17. **Reorder.** Open "Reorder PDF pages" with `small-2.pdf`. Hold a finger on page 1 until it
    lifts, then drag it to after page 3: the other pages move aside to show where it will land.
    Each page shows its new place in large type and "was 1" for the page it was. Also drag a page
    by its handle (the two lines in its corner), which starts at once. Tap page 5, then "Move
    earlier" twice, then "Rotate right" and "Delete". Try "Undo", "Redo" and "Reset to original
    order". Tap the corner button with the arrows on a page: a larger picture opens, with
    "Next page". Change "Size of the pages" to Large. Save and download, and check the pages.
18. **Rotate.** Open "Rotate PDF pages" with `small-1.pdf`. Tap the turn button on page 2, then
    "Rotate left" for all. Save and download, and check the pages in the phone's viewer.
19. **Password.** Open "Rotate PDF pages" with `protected-password-secret.pdf` and give the password
    `secret`. Save and download. The phone's viewer should ask for `secret` again before showing
    the file. Do the same in "Compress PDF". Merge, by contrast, gives a file with no password.

## The tools for one file

Each starts from the home page, where the tools are now in groups. Try them in English, and at least
steps 24, 27, 28 and 30 to 34 in Arabic too.

20. **Photos to PDF.** Open "Convert images to PDF" and pick two photos from the phone, one of them taken
    upright. Both should be the right way up in the file. On an iPhone, this also tests its own
    format (HEIC).
21. **PDF to pictures.** Open "Convert a PDF to images" with `small-1.pdf`. Download one picture, and all.
22. **Resize.** Open "Resize an image", pick a photo, and set a limit of 50 KB. The result should name its
    size, and be below 50 KB.
23. **Protect and unlock.** Protect `small-1.pdf` with a password, and open the result in the phone's
    viewer. Then unlock that file again.
24. **Sign.** Open "Sign a PDF" with `small-1.pdf`. Draw a signature with a finger: the page must not
    scroll meanwhile. Put it on the page, drag it, and pull its corner to make it larger. Add your
    name as text, in Arabic too. Save and check it in the phone's viewer.
25. **Fill in a form.** If you have a PDF form without private details, fill it in. The keyboard of
    the phone must not hide the field.
26. **Watermark.** Open "Add a watermark to a PDF" with `small-1.pdf`. Type a word in Arabic and change the angle. The
    preview should follow, and the saved file should look the same. Turn on "Bold" ("خط عريض") and compare again.
27. **Page numbers.** Add numbers with Arabic-Indic digits to `small-2.pdf`, once with "Bold" on.
28. **Crop.** Open "Crop a PDF" with `small-1.pdf`. Draw a box with a finger, then drag a corner. Try
    "Trim to the content".
29. **Metadata.** Open "Edit or remove PDF metadata" with `small-1.pdf`. Set a title, save, and open the
    result with the same tool: the title should be there. Remove everything, and check again.

30. **Add text.** Open "Add text to a PDF" ("الكتابة على ملف PDF") with `small-1.pdf`. Tap an empty place on the
    page: the keyboard opens and must not hide the place where you type. Type your name in Arabic with
    the phone's Arabic keyboard, then a space and a number, then a word in English. The letters
    should be joined while you type. Tap elsewhere on the page to finish: the text should not jump or
    change its look.
31. **Move and change it.** Drag the text with a finger: the page must not scroll meanwhile. Pull its corner to
    make it larger. Tap "Edit the text", add a second line, and tap elsewhere. Tap "Undo" twice and
    "Redo" twice.
32. **Marks and date.** Choose "Tick" and tap the page, then "Date" and "Add to the middle of the page".
    Save, and check in the phone's viewer that everything is where you put it. Press on the Arabic text
    to select it, copy it, and paste it into a message: write down what arrives.

33. **Bold.** Open "Add text to a PDF" again with `small-1.pdf`, in Arabic. Tap the page and type your name in Arabic.
    While the keyboard is open, scroll up and tap "خط عريض" ("Bold"): the keyboard should stay, and the letters
    become thick at once. Write down if the button is hard to reach.
    Type a word in English after it. Tap elsewhere: nothing should jump or change its look.
34. **Bold again.** Tap another place and type: this box should be bold too. Tap "خط عريض": it becomes thin. Tap "Undo"
    and "Redo". Save, and compare both boxes in the phone's viewer with what you saw on the page.

If you have more than one browser on the phone (for example Chrome and Samsung Internet, or
Safari and Firefox), repeat steps 1 to 8 in the second one.

## How fast it is

The site can show its own measurements on staging. They never leave the phone, so a screenshot is
the only way to share them. Do this on each phone, on mobile data if you can.

35. **First visit.** Close all tabs of the site and clear the browser's cache, or use a private tab.
    Open https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/merge-pdf/?perf=1 (note the
    `?perf=1` at the end). A dashed box, "Measurements", appears under the tool. Choose `small-1.pdf`
    and `small-2.pdf`, merge, and take a **screenshot of the box**.
36. **Second visit.** Open the same address again, without clearing anything. Do the same and take
    another screenshot. "Engine: download" should be far smaller now.
37. **Many pages.** Open `/en/extract-pages-from-pdf/?perf=1` on the same site with `large-55mb.pdf`.
    Wait for the pages, tap page 1, extract, and take a screenshot.
38. **Compression.** Open `/en/compress-pdf/?perf=1` with `large-55mb.pdf`. Compress and take a
    screenshot.

The Arabic pages take `?perf=1` too. iPhones do not say how much memory they have, so the first line
reads "not known" there.

## What to write down

For each phone and browser:

- Phone model, for example "Samsung Galaxy A54" or "iPhone 13"
- Browser and, if you can find it, its version
- For each step that went wrong: the step number, the language, the file sizes, and what you saw.
  A screenshot helps.
- How long the large merge took, roughly
- Anything that looked odd, even if it worked

A filled-in example:

```
Phone: iPhone 13, Safari
English: all fine. Large merge about 25 seconds.
Arabic: step 3, the arrows point the wrong way. Screenshot attached.
Dark mode: the file list has grey text on grey, hard to read.
```

Paste your notes into the planning chat. Nothing on the site reports anything back to us, so your
notes are the only record.
