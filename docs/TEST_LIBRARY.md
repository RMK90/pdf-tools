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

### Manifest

One row per file in `corpus/manifest.csv`:

```
id,path,category,lang,kind,pages,bytes,source,password,ground_truth,notes
ar-dig-001,ar-digital/report-01.pdf,ar-digital,ar,digital,12,845112,public,,ar-digital/report-01.txt,
```

- `kind`: `digital` or `scanned`.
- `ground_truth`: path to a plain-text file with the correct text, where one exists.

### Ground truth

Accuracy can only be measured against known-correct text. Targets:

- 50 Arabic scanned pages with hand-checked text.
- 50 Arabic digital pages with text copied from the source document.
- 20 tables with a correct CSV each.
- 10 bank statements with a correct transaction list each.

### How it is used

`pnpm corpus:run` runs each tool over the matching categories and writes a report: pass rate per tool and category, failures with reasons, character and word error rates for Arabic. The report contains file IDs only, never content.

## 2. Competitor test

Purpose: confirm that the gaps this project targets are real before building for them.

**Use public or synthetic documents only.** Do not upload private documents to other sites.

### Protocol

1. Pick 20 test files: 8 Arabic digital, 6 Arabic scanned, 3 mixed, 3 tables.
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
