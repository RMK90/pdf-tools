# How to run the competitor test

This test shows how well other sites handle Arabic PDFs, before we build for it. The computer makes the files and gives the scores. **You do the uploads and downloads by hand.** No script here opens or contacts another site.

All files are made up, so they are safe to upload. Do not use any other file, and never one of your own.

You need the project folder and a terminal in it. On Windows, open the project folder, right-click an empty spot and choose "Git Bash here".

## 1. Make the files

Start with the quick round. It has 40 uploads: 4 files, 2 tasks, 5 sites.

```
pnpm competitor:kit --quick
```

This makes the folder `competitor-test` with:

| What | For |
| --- | --- |
| `inputs/` | The PDF files to upload. The `.txt` beside each one is the correct text. Do not upload it |
| `record.csv` | The sheet that you fill in |
| `results/` | An empty folder for each site and task, for what you download |
| `sites.json` | The list of sites. To change it, edit it in Notepad and run the command again |

You can run the command again at any time. What you have typed into the sheet stays.

## 2. Upload, download, save

Open `record.csv` in Excel. For each row:

1. Open the site in your browser and find the tool for the task:

   | Task in the sheet | Tool to look for |
   | --- | --- |
   | `pdf-to-word` | PDF to Word. If it asks, choose Word (`.docx`) and turn text recognition (OCR) on for scanned files |
   | `ocr-or-text` | OCR, or PDF to text. Choose Arabic if there is a choice of language. Download as text, Word or PDF |
   | `compress` | Compress PDF, with the setting that the site suggests |
   | `edit-line` | Edit PDF. Change one word in the second line of the text, and save |

2. Upload the file named in `file_id` from the `inputs` folder.
3. Save the result in `results`, in the folder of that site and task. The name must contain the file id. For example: `competitor-test/results/PDF24/pdf-to-word/ar-digital-02.docx`. If the site adds words to the name, leave them.
4. Fill in two columns:

   | Column | What to type |
   | --- | --- |
   | `free_or_paid` | `free` if it simply worked. `capped` if it worked but there is a limit, such as two files a day. `paid` if it only works with payment |
   | `uploaded` | `yes` if the file was sent to the site, `no` if the site says that it works in your browser. If you are not sure, type `yes` |

Leave `score` empty, except for `edit-line` (see below). `notes` is for anything you want to say.

Save the sheet as **CSV UTF-8**.

### When something goes wrong

Write it down and go on with the next row. Do not pay, and do not make an account.

| What happens | What to do |
| --- | --- |
| The site asks for payment | Type `paid`, and `payment` in `notes`. Save no file |
| The site asks for an account | Type `capped`, and `account` in `notes`. Save no file |
| A daily limit is reached | Try that row again the next day. If you do not want to, type `capped`, and `limit` in `notes` |
| The site refuses the file or shows an error | Type `free`, and what it said in `notes`. Save no file |
| The site has no such tool | Type `no tool` in `notes` |

A row without a result then counts as 0. A row where you typed nothing counts as not done yet.

## 3. Score the `edit-line` rows yourself

Only the full round has them. Look at the result and type the score:

| Score | Meaning |
| --- | --- |
| 0 | Failed or unusable: the line could not be changed, or the file does not open |
| 1 | The new word is there, but the letters are not joined, stand in the wrong order, or the rest of the line has moved badly |
| 2 | Usable, with visible errors, such as another font or a small shift |
| 3 | Correct: the line looks as if it had always been so |

## 4. Get the scores

Close Excel first.

```
pnpm competitor:score
```

This fills in `score` for the other tasks, adds what it measured in brackets behind your notes, and shows the report. The report is also saved as `competitor-test/report.md`. You can run it as often as you like, also halfway through. It says how many rows are open, and gives a verdict only when none is. A score that you type for these tasks yourself is replaced.

You can paste the report into the planning chat. It holds only averages, names of sites and counts.

## 5. What the verdict means

After the quick round, the report is **provisional**. It says one of three things:

- **The gap counts as shown.** Other sites are weak on both tasks. You can stop here.
- **The gap counts as not shown.** Other sites do both well. Tell the planning chat.
- **The quick round is not clear enough.** Run the full round.

The full round has 400 rows. Your 40 rows stay filled in:

```
pnpm competitor:kit
```

Then go on as in step 2. The gap is shown if at least two of the four tasks average 2 or lower.

## How the scores are made

For the two tasks about text, the script reads the text of the result and compares it with the correct text:

| Score | Wrong characters | Words in the right order | Numbers that are right |
| --- | --- | --- | --- |
| 3 | At most 2% | At least 98% | All |
| 2 | At most 15% | At least 90% | At least 80% |
| 1 | At most 60%, or at least 30% of the words are there | | |
| 0 | Anything else, no text, or no result | | |

Spaces, line breaks, stretched letters and the shape of digits (1 or ١) do not count. Missing diacritics do. A file that can be read in more than one way, such as a table from the left or from the right, counts with the best one. So the scores are, if anything, too kind to the other sites. The script judges text and not looks: fonts, colours and places are not scored.

One limit is known: in a PDF result of the two files with full diacritics (`ar-digital-04` and `ar-scanned-06`), some marks are read at the wrong letter, so a correct result can get a 2. Neither file is in the quick round. Word and text results are not affected.

For `compress`:

| Score | Meaning |
| --- | --- |
| 3 | Everything is there, and the file is at least 5% smaller |
| 2 | Everything is there, but the file is not smaller |
| 1 | More than 2% of the text is gone, or the page looks different |
| 0 | Pages or more than half of the text are gone, the file does not open, or there is no result |

The numbers are in `scripts/competitor/measure.ts`. Results can be `.docx`, `.txt` or `.pdf`. If a site gives an old `.doc` file, open it in Word and save it as `.docx`.
