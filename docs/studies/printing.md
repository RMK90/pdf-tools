# Printing from the tool

S46, 1 January 2027. Our tool stands in a frame with a sandbox, and `print()` does nothing there. The questions: can the page of the editor alone get the flag for it, `allow-modals`, what does that open, and can one print without it? Nothing was changed on the site.

**Answer:** the flag can be given, and it opens five things, none of which sends anything anywhere. But "the page of the editor alone" does not hold as the site is built: somebody who comes from another tool with "Continue with" keeps the frame of that tool, without the flag. And there is a way without it: **the page around the frame prints, and shows nothing on paper but the frame.** It works in Chrome and Firefox with the sandbox of today, and the page never sees the document. Only how many sheets there are has to be told to it, unless one page is printed at a time.

The scripts are in `scripts/spikes/printing/`: two origins on this computer, with the headers that our code writes for both.

## What the flag opens

By the standard [1] the flag lifts one limit, and it names what falls under it: `alert`, `confirm`, `prompt`, `print` and the question before leaving a page. `node scripts/spikes/printing/flags.mjs`, each started by a click in the frame:

| In the frame | Today | With `allow-modals` |
| --- | --- | --- |
| `print()` | Nothing, and no event | Prints the frame |
| `alert`, `confirm`, `prompt` | No window. "No" and nothing come back | The window of the browser, which holds up the whole tab |
| "Leave this page?" after work in the tool | The event comes, the question does not | The question, in Chromium, Chrome and Firefox |
| `<dialog>` | Opens | Opens |
| File field | Opens | Opens |
| The picker for saving, `showSaveFilePicker` | Refused | Refused. Its own standard asks for a frame of the same origin [2]. Firefox and WebKit have none |
| A new window | Nothing | Nothing |

The same in Chromium 161, Chrome 159, Firefox 162 and WebKit 27.2, except that Playwright's WebKit for Windows prints nothing at all, also without a sandbox, and did not ask before leaving. So **Safari is not tried**, for anything on this page that prints. There are old reports of empty sheets when a frame prints on an iPhone [3].

**What is printed** (`paper.mjs`): in Chrome the frame alone, each of its sheets on paper of its own, and nothing of the page around it. In Firefox only the events were seen, before and after printing.

**A frame inside of the frame cannot have the flag alone.** A frame has its own limits and all those of what it stands in. Tried: the inner one alone has the flag, nothing is printed; the outer one alone has it, the outer one can print and the inner one cannot.

## The editor alone?

The flag is a word in `ToolPage.astro`, and could depend on the tool. But a sandbox counts from the moment a frame is loaded, and "Continue with" keeps the frame (`show-page.ts`), since the result is in it:

- From "Merge" on to the editor: no flag, and printing does nothing.
- From the editor on to "Compress": the flag is still there.

So either every tool has it, or the button is shown only when the editor was opened by itself. The frame can find out: after `print()` without the flag no `beforeprint` has come.

## What could be done with it

| Who | What it gains |
| --- | --- |
| A script on the page around the frame, such as an advert's | Nothing. It can show such windows itself, and it can already load the frame again with any sandbox it likes. The sandbox does not protect the tool from the page |
| A document made to attack the tool | Nothing as long as it stays in the engine: a worker has no windows. If it got into the page of the tool, it could show a window with words of its own under the name of our site, hold up the tab, open the print window again and again, and ask before leaving. It could read the document without the flag as well. **It gains no way to send anything** |
| We ourselves | The question before leaving, when there is work that was not saved. Today we cannot ask |

Against it: a guard less, for good. And the browsers have wanted to take `alert` and its like away from frames of other origins: Chrome did so in 2021 and took it back [4], and Firefox keeps the question open [5]. That was never about `print`.

## Ways without the flag

| Way | Works? | Why, or why not |
| --- | --- | --- |
| **The page around it prints** | **Yes, in Chrome and Firefox** | Rules for paper hide everything but the frame and make it as high as its sheets. Three sheets came out as three, each with its own word alone. Of 300 all came out right in Chrome, in Firefox the first 255, and the rest stayed empty. The page needs the number of sheets, not the document |
| Ctrl+P today | Yes, but useless | The heading, the frame with its buttons and the texts below come out. The rule above would mend this, too |
| A new window with the finished PDF | Needs `allow-popups` and `allow-popups-to-escape-sandbox` | With the first alone the window has our sandbox: Chrome opened none for a PDF, and nothing can be printed in it. Both together **open a way out**: a script in the frame can open any address with words of the document in it, and no policy of ours forbids that. Worse than `allow-modals` |
| The PDF in a frame inside of ours | Not in Chrome | Chrome shows no PDF in any sandbox, also not with `allow-modals`. Firefox shows it. Our policy forbids such a frame as well |
| A file that prints itself when it is opened | No | The saved file would do so for everybody who gets it. It needs a script, which our own `inspect` reports as hidden. The form without a script ("Named", "Print") is not reported by `inspect`, and we did not see it start a print in Chrome or Firefox |
| Save, open, print | Yes, as today | Two steps more, and the sharpest print: the program prints the file itself |

## What printing would take, by either way

- The sheets have to be made: each page drawn by the engine as a picture, or as shapes. At 200 dots to the inch a page of A4 is about 4 million pixels. A long file needs a limit, or work in parts, for Firefox as well (255 sheets).
- Paper: one size for the whole print in this trial. Pages lying and standing in one file need a rule.
- The sheets of the print leave the tab for the print system of the computer. That is what the person asks for, but one line should say so when a printer is in a network.

## Recommendation

1. **Leave the sandbox as it is.**
2. If printing is wanted, build it as **"the page around it prints"**, on staging first, and only for **the open page** at the beginning. Then the page learns nothing: always one sheet. Ctrl+P becomes useful at the same time.
3. For a whole file the page would have to learn the number of sheets. Today the height of the frame is kept coarse so that it does not (`docs/THREAT_MODEL.md`). That is a question for the owner. Until then, "save and print from there" stays for whole files.
4. Only if that fails in Safari, where somebody has to try it on a real Mac and iPhone, think of `allow-modals`, and then for every tool alike.

## Five lines for the report

- `allow-modals` can be given to the page of the editor, but it does not stay with the editor: "Continue with" carries the frame, with or without the flag, from tool to tool.
- It opens exactly five things: `print`, `alert`, `confirm`, `prompt` and the question before leaving. No window, no file access and no way to send anything.
- A frame inside of the frame cannot have it alone, and a new window would need two other flags that do open a way out.
- There is a way without it: the page around the frame prints and shows only the frame. Tried in Chrome and Firefox with today's sandbox. The page never gets the document; for more than one sheet it has to know how many there are.
- Advice: leave the sandbox, print the open page that way if it is wanted, and try it in a real Safari first.

## Not tried

Safari on a Mac, an iPhone or iPad, Android, a real printer, sheets with pictures, and our real tool: all of this was done with a made page.

## Sources

Read on 1 January 2027.

1. https://html.spec.whatwg.org/multipage/browsers.html#sandboxing, and the steps of `print()`: https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#printing
2. https://wicg.github.io/file-system-access/, 3.1
3. https://bugs.webkit.org/show_bug.cgi?id=192585, seen only in a search result
4. https://groups.google.com/a/chromium.org/g/blink-dev/c/hTOXiBj3D6A and https://www.theregister.com/2021/08/05/google_chrome_iframe/, seen only in search results
5. https://bugzilla.mozilla.org/show_bug.cgi?id=1624978
