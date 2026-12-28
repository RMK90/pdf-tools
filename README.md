# UnseenKit

The source code of UnseenKit. The repository and its packages are called `pdf-tools`.

A free website with PDF tools, in seven languages: English, Arabic, Spanish, Portuguese, French, German and Italian. No account, no limits on everyday tools, and
your files stay on your device: every tool runs in your browser.

Live since 24 December 2026 at https://www.unseenkit.com. See `PROJECT_STATE.md` for where the project stands.

## The tools

| Group | Tools |
| --- | --- |
| Organise pages | Merge, split, extract pages, delete pages, reorder, rotate, compare two files |
| Convert | Images to PDF, PDF to images, PDF to text, convert an image |
| Reduce size | Compress, compress to a set size, compress or resize an image |
| Protect | Add a password, remove a password you know, edit or remove metadata |
| Sign and fill in | Sign with a drawn, typed or uploaded signature, add text, marks and dates anywhere, fill in a form, flatten |
| Edit pages | Watermark, page numbers, Bates numbers, header and footer, crop a PDF or an image, repair a damaged file |

Tools for scans and Office files are planned, see `ROADMAP.md`. They will run
on servers of this project, never on services of others.

## How privacy is enforced

Not by promise only. These hold in the code, and tests fail when one of them breaks.

- **The tools live on an origin of their own.** The pages of the site are on one origin, the tools in
  a frame from another. Scripts of a page, ads included, cannot read what is in the frame. Tests
  play a hostile page in Chromium, Firefox and WebKit.
- **Ads change nothing for the tools.** They are off today. A test runs a tool in three browsers with ads
  around it, and fails if the tool asks for anything.
- **The tool origin may talk to nobody.** Its content security policy allows requests to itself only.
  A test for every tool processes a file in a real browser and fails if anything is requested
  meanwhile.
- **Nothing about a document crosses to the page around it.** The two exchange a short list of messages:
  a state, an error code and a coarse height. No names, no page counts, no text.
- **The tools store nothing.** No cookies, no browser storage. A test looks in all of it after a file was
  processed. When ads are on, Google may store something for the pages around the tools, and the
  privacy page says so.
- **The privacy page is checked too.** The build fails when it says something else than the
  configuration about ads, analytics, other companies or where the tools run.
- **You can compare.** Every page links to the exact source it was built from, and a check compares every
  file on the site with that source, byte for byte.

What this does not cover is written down as well: `docs/THREAT_MODEL.md`.

## Run it yourself

You need Git, Node and a recent pnpm (tested from 10.34). pnpm switches to the pinned pnpm and Node versions itself.

```
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm dev
```

The site is then at http://localhost:4321, the tools at http://localhost:4322.

## Test it

```
pnpm lint
pnpm typecheck
pnpm test
pnpm i18n:check
pnpm licences:check
pnpm build
pnpm budget:check
pnpm test:e2e
```

These also run in CI, once for each pull request, and in every browser once a week. `pnpm test:changed` runs only what
your change calls for, and `pnpm push:checked` pushes your branch when none of that failed. `pnpm bench` and its variants measure speed against the budgets of `SPECS.md`. The
PDF files of the tests are made by scripts in `fixtures/`: the repository holds none. More in
`docs/TESTING.md`.

Name, addresses, operator and feature flags are settings, in `packages/config`, with environment
variables such as `SITE_NAME`. The settings of the public site are in
`scripts/deploy/production.env`. If you run a copy of the site for others, put your own name, operator and addresses
there, and link to your source as the licence asks (`SOURCE_REPOSITORY`).

Contributors: a Git hook accepts only GitHub no-reply commit emails. Set yours with `git config user.email "<id>+<login>@users.noreply.github.com"`.

## Documents

| File | Purpose |
| --- | --- |
| `SPECS.md` | Product and technical specification |
| `ROADMAP.md` | Phases and quality gates |
| `DECISIONS.md` | Decision log |
| `PROJECT_STATE.md` | Current status |
| `CLAUDE.md` | Working instructions for Claude Code |
| `docs/THREAT_MODEL.md` | What is protected against whom, and what is not |
| `docs/LAUNCH.md` | The steps to put the site on its own domain |
| `docs/THIRD_PARTY.md` | Dependency licence policy and register |
| `docs/TEST_LIBRARY.md` | Test library and competitor test protocol |

## Licence

AGPL-3.0-or-later. See `LICENSE`. Parts made by others keep their own licences, see `docs/THIRD_PARTY.md`.
