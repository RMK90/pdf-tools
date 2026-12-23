# Test library and competitor test

Two owner tasks for Phase 0. Both feed the quality gates.

## 1. Test library (corpus)

A private set of 300 or more real files, kept in `corpus/`. This folder is git-ignored and must never be committed, because real documents can contain personal data.

### What to collect

| Category | Folder | Target count | Notes |
| --- | --- | --- | --- |
| Arabic, digital | `ar-digital/` | 50 | Reports, letters, contracts, forms exported from Word or similar |
| Arabic, scanned | `ar-scanned/` | 50 | Scans and phone photos, varied quality |
| English, digital | `en-digital/` | 40 | Mixed layouts, multi-column, tables |
| English, scanned | `en-scanned/` | 30 | Scans and phone photos |
| Mixed Arabic and English | `mixed/` | 30 | Both scripts on the same page |
| Fillable forms | `forms/` | 20 | Government and bank forms |
| Bank statements | `bank/` | 30 | At least 5 different banks, digital and scanned |
| Tables | `tables/` | 20 | Ruled and unruled |
| Large files | `large/` | 10 | 50 MB and above, 500 pages and above |
| Problem files | `edge/` | 20 | Password-protected (with the password noted), damaged, unusual page sizes, very old PDFs |

Prefer public documents: published reports, public forms, open-licence books. Use private documents only if they are your own.

### Step by step

You need the project folder and a terminal in it. On Windows, open the project folder, right-click an empty spot and choose "Git Bash here".

**1. Make the list.** Run this once now. It makes the folders and tells you that they are still empty:

```
pnpm corpus:scan
```

**2. Put files in.** Copy PDF files into the folders below `corpus/`. The table above says which folder is for what. File names do not matter and are never changed. Subfolders are fine. Only PDF files are used, so save photos of pages as PDF first. Then run the same command again:

```
pnpm corpus:scan
```

It gives each file an id, such as `ar-dig-001`, and writes them to `corpus/manifest.csv`. Run it again whenever you add files.

**3. Fill in what only you know.** Open `corpus/manifest.csv` in Excel. You may type in these columns, and the scan never changes them:

| Column | What to type |
| --- | --- |
| `source` | Where the file comes from, for example `public` or `own` |
| `password` | The password, if the file has one. For a password of digits only, format the cell as text first, or Excel drops zeros at the start |
| `ground_truth` | The text file with the correct text, for example `ar-digital/report-01.txt`. See below |
| `notes` | Anything you like |

You may also correct `lang` (`ar`, `en`, `mixed` or empty). The other columns belong to the scan. Save as **CSV UTF-8**, and close Excel before the next command. If you typed a password, run `pnpm corpus:scan` once more.

**4. Look for mistakes in the list:**

```
pnpm corpus:validate
```

**5. Run the test:**

```
pnpm corpus:run
```

This needs time with large files. If it is interrupted, `pnpm corpus:run --resume` goes on where it stopped. For a quick try, use `pnpm corpus:run --limit 20`.

### How to read the report

The report appears on screen and is saved as `report.md` in a new folder below `corpus-reports/`.

- **Passed:** the share of files that worked, for each operation and folder. This is the number for the quality gate.
- **Failures:** the reason and the ids. Look up an id in the manifest to find the file.
- **Text accuracy:** how many characters and words came out wrong. 0% is perfect. Scans show 100% until text recognition exists.
- **Time and memory:** useful for comparing one run with the next.

| Reason | Meaning |
| --- | --- |
| `encrypted-needs-password` | The password is missing or wrong in the manifest |
| `unsupported-file` | The file is not a PDF |
| `corrupt` | The file is a PDF, but damaged beyond repair |
| `too-large` | The file needs more memory than allowed |
| `timeout` | The file took longer than two minutes |
| `wrong-page-count` | The result has too few or too many pages |
| `file-missing` | The file was moved or deleted. Run `pnpm corpus:validate` |
| `engine-failure`, `crashed`, `unexpected-error` | A bug, or a very unusual file. Worth reporting |

The report holds ids and numbers only: no file names, no text, no pictures. You can paste it into the planning chat. **Never share the manifest**, because it holds file names and passwords.

### Ground truth

Accuracy can only be measured against known-correct text. Targets:

- 50 Arabic scanned pages with hand-checked text.
- 50 Arabic digital pages with text copied from the source document.
- 20 tables with a correct CSV each.
- 10 bank statements with a correct transaction list each.

Save the text as a `.txt` file in UTF-8, next to the PDF. It must hold the text of the whole PDF, so for long documents first save the pages you want as a PDF of their own. Line breaks and extra spaces do not matter. CSV files are listed and checked for presence, but not compared yet.

### How a file is judged digital or scanned

The scan reads the text of every page. A page counts as digital if it has at least ten readable letters or digits. A file is `scanned` if fewer than half of its pages are digital. A scan that already went through text recognition therefore counts as digital.

## 2. Competitor test

Purpose: confirm that the gaps this project targets are real before building for them.

**Use public or synthetic documents only.** Do not upload private documents to other sites.

The kit makes the 20 files and the sheet, and scores most of the results. **How to run it, step by step: `docs/COMPETITOR_TEST.md`.** Uploads and downloads are done by hand: no script contacts another site.

### Protocol

1. Use the 20 files of the kit: 8 Arabic digital, 6 Arabic scanned, 3 mixed, 3 tables. All of them are synthetic.
2. Run each through the top five sites for these tasks: PDF to Word, PDF to text or OCR, compress, edit a line of text.
3. Score each result from 0 to 3:
   - 0: failed or unusable
   - 1: text present but order, letter shapes or layout badly broken
   - 2: usable with visible errors
   - 3: correct
4. Record whether the task was free, capped or paid, and whether the file was uploaded.

### Record sheet

```
site,task,file_id,score,free_or_paid,uploaded,notes
```

### What decides the gate

The gap is real if the average Arabic score across the five sites is 2 or lower on at least two of the four tasks. If competitors already score 3 on Arabic, raise it with the planning chat before Phase 2.

### The quick round

A quick round may come first (D-078): four files (1 Arabic digital, 2 Arabic scanned, 1 mixed) and two tasks, PDF to Word and PDF to text or OCR. Its verdict is provisional:

| Averages of the two tasks | Verdict |
| --- | --- |
| Both 2 or lower | The gap counts as shown |
| Both above 2.5 | The gap counts as not shown |
| Anything else | Run the full round |
