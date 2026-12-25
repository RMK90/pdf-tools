# Repairing damaged files

How `repair` works, for whoever changes it. Code: `packages/pdf-core/src/repair.ts`. Cases: `fixtures/damage-cases.ts`.

## Three outcomes, and one for a file that is not damaged

| Outcome | When | Handed over |
| --- | --- | --- |
| All pages back (`whole`) | Every page can be read and shows something, every picture is complete, and the list of pages was in the file | The new file |
| Partly back (`partly`) | A page came back empty, a picture is lost or incomplete, or the list of pages was lost | The new file, with the numbers of those pages |
| Nothing back (`nothing`) | No page can be read | Nothing, with the reason: the end is missing, or nothing readable was found |
| Not damaged (`sound`) | It opens as it is, the engine repaired nothing after all pages were read, and nothing is missing | Nothing. The person keeps the own file |

A file whose list of pages was lost is always `partly`: nobody can know whether all pages were found, or their order.

## Steps

1. Open the file as it is. The engine repairs broken tables and trailers by itself.
2. If that fails: cut the file back to its last whole object. Then: start at the first whole object, behind a new header.
3. If it opens without pages: use the one list of pages that belongs to no other, or make a new list of all pages found.
4. Put a blank page where the list names a page that is lost.
5. Look at every page: does it show text or ink, and is every picture as long as its size says? Only then ask the engine whether it repaired anything, since it notices some damage only while it reads.
6. Save, open the result again and look at every page again. It must open without repair and hold the same, or nothing is handed over.

A file that needs a password asks for it, and the result has the same password (D-043). When the part that holds the encryption is lost, the engine opens the file without asking and every page is blank. That counts as nothing back.

## What it cannot notice

- A word, a line or a part of a page that is missing, if the rest of the page is there.
- Wrong bytes inside a picture that still has its full length.
- Pages that were lost together with the list of pages.

The page says so, and the result for a file without damage says "No damage was found", not that there is none.

## Pictures

- The bytes of a picture are counted. Loading each picture instead leaves memory behind in the engine, about as much as its data: 1,277 MB for a file of 200 MB, against 742 MB now.
- JPEG 2000 is the exception. The engine hands it out without decoding, so its length says nothing, and it is loaded.

## From other tools

A tool that reports `corrupt` to the page around it makes the page show a link to this tool. The link is in the page, not in the frame: the sandbox of the frame lets no link lead out. The page learns nothing new about the file.

## Measured

`pnpm bench:tools repair`, with files whose trailer is lost. Work in ms, on the development computer:

| Browser | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 113 | 796 | 1,394 |
| Firefox | 148 | 754 | 1,882 |
| WebKit | 138 | 852 | 1,383 |

Engine memory for 200 MB: 742 MB. Longest stall: 44 ms.
