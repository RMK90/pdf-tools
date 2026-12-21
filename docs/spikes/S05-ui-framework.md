# S05: UI framework of the tool frame

Question: what should the shared tool components be written with?

**Answer: Preact 11.3.0** (D-027).

The same component was built four ways: file field, drop area, keyed list with move and remove buttons
that keep the focus, and a live region. Vite 8.4.4, production build, 2026-12-21.

| | Minified | Gzip | Licence | Own dependencies | Build plugin | Latest change on npm |
| --- | --- | --- | --- | --- | --- | --- |
| Plain TypeScript | 1.4 KB | 0.8 KB | none | none | none | n/a |
| Solid 1.9.21 | 14.1 KB | 5.6 KB | MIT | 3 | `vite-plugin-solid` (Babel) | 2026-12-20 |
| **Preact 11.3.0** | 14.6 KB | 6.1 KB | MIT | **none** | **none** | 2026-12-05 |
| Svelte 5.63.0 | 42.4 KB | 16.6 KB | MIT | 14 (mostly the compiler) | `@sveltejs/vite-plugin-svelte` | 2026-12-20 |

- **Size** rules out none of them: the budget is 150 KB. The finished tool, with all components and both languages, is 17.6 KB with Preact.
- **Accessibility and right-to-left** are the same in all four. They come from the HTML and from logical CSS, not from the framework. What matters is control over focus after a list changes, and all four give it.
- **Plain TypeScript** is smallest, but every state (opening, locked, failed, working, done) would need hand-written updates. That is where mistakes in focus and announcements come from, times about 20 tools.
- **Preact over Solid and Svelte:** nothing else is installed with it, which matters on the origin that handles documents. JSX is compiled by the build tool we already have, and is type-checked and linted by the tools we already have.

Not measured: speed with very long lists. Memory limits a job long before that matters.

## The merge tool measured through its interface

`pnpm bench:ui`, 2026-12-21. Windows 10, 24 logical cores, 32 GB. Median of 3 runs, a new browser for
each, inside the shell page. Two files of the given size, so "100 MB" handles 200 MB.

| Browser | File (two of each) | Open and preview (ms) | Merge and save (ms) | Longest stall of the interface (ms) | Process memory (MB) |
| --- | --- | --- | --- | --- | --- |
| Chromium | 1 MB | 101 | 14 | 10 | 160 |
| Chromium | 10 MB | 140 | 83 | 11 | 273 |
| Chromium | 100 MB | 411 | 692 | 10 | 1060 |
| Firefox | 1 MB | 260 | 15 | 8 | n/a |
| Firefox | 10 MB | 271 | 82 | 7 | n/a |
| Firefox | 100 MB | 442 | 570 | 10 | n/a |
| WebKit | 1 MB | 212 | 46 | 26 | n/a |
| WebKit | 10 MB | 257 | 127 | 26 | n/a |
| WebKit | 100 MB | 605 | 819 | 136 | n/a |

"Open and preview" includes loading the engine from the same computer and drawing both first pages. The
engine alone needed about the same time in S03 (`S03-mupdf.md`): the interface adds little, and keeping
links, forms and bookmarks costs nothing that shows here. The files are synthetic and have few of them.
