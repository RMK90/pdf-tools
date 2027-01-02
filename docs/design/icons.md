# The icons of the tools

Every tool has an icon of its own, drawn for this project (S42). They stand in
`packages/tools/src/icons.ts`, one record by the id of the tool. A tool without an icon does not pass
the type check. A page that stands in the lists by itself has one too, in `pageIcons`: "Passport
photo", a portrait in a frame (S47). All of them, in three sizes, light and dark, in both directions: `icons.png` here,
and `/en/tool-icons/` and `/ar/tool-icons/` on staging. That page is not in the public build, not in
the sitemap, says `noindex`, and nothing links to it.

## Rules for a new one

- 24 by 24, strokes of 2 with round ends and corners, in `currentColor`. One path, and at most one
  filled part (`solid`). Nothing from an icon library, and no sign, colour or shape that belongs to
  the product of another maker. Letters are strokes, not text.
- Between two strokes at least 1 unit stays empty, better 2. At 20 px less than that is a blot.
- A page has one of three shapes: `page` with a folded corner for what a page becomes, `openPage` for
  a page with something beside it, `plainPage` for what is done on the page. So the many tools for
  pages differ in outline too.
- `turns` is for an icon that points along the line of text: `merge`, `reorder`, `images-to-pdf`,
  `pdf-to-images` and `sign`. It turns round where text runs from the right. One with a letter or a
  number never does. `rotate` and `convert-image` do not either: clockwise is clockwise everywhere.
- The icon is decoration: `aria-hidden`, with the name of the tool beside it.

After a change:

```
node scripts/design/icon-likeness.ts          # the nearest pairs at 20 px
pnpm build && node scripts/design/icons.ts    # the picture here
```

Likeness is the ink that two icons share at 20 px, divided by the ink that either has. The nearest
pairs are `compress` and `page-numbers` (0.78), then `page-numbers` and `redact`, and `pdf-to-text`
and `pdf-to-word` (0.77): the same page, with something else on it. `e2e/tool-icons.spec.ts` fails at
0.80. The first drawings had fifteen pairs from 0.80 to 0.85, which is why locks, tag, lens, cross and spanner
stand beside the page and not on it.

## Where they show

- `apps/web/src/components/ToolIcon.astro`: the rows of the home page, the head of a tool page in the
  colour of its group, and the lists of other tools there. The pages of one tool ("Exact sizes") have
  none, since all would be the same.
- The home page draws each icon once, in the row of its tool. The search and "your tools" point to
  that drawing with `<use>`.
- "Passport photo" shows its own icon in the rows, the search, "your tools", the lists on tool pages
  and the card "Open a file" of the new home page. The public site keeps that of "Crop image" until
  `NEW_SITE_WAITS` is false, and `check-build.ts` refuses the new one there before that.
- The tool frame gets the icon of a tool only when another tool leads to it (`frameTools`), for the
  buttons of "Continue with".
- The groups keep their six icons, in `Icon.astro`.
- `check-build.ts` refuses a public build with the icon of a tool that is not public yet.
