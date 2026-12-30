import type {
  Block,
  Border,
  Borders,
  Box,
  DocumentBlocks,
  Run,
  TextLayout,
} from '@pdf-tools/reading';

/** Word opens no page that is wider or higher than 22 inches. */
const LARGEST = 1584;

/** A document with larger pages, drawn as much smaller as Word needs it. All others come back as they are. */
export function scaled(document: DocumentBlocks): DocumentBlocks {
  const largest = Math.max(1, ...document.pages.flatMap(({ width, height }) => [width, height]));
  if (largest <= LARGEST) return document;
  const by = LARGEST / largest;
  const box = ([left, top, right, bottom]: Box): Box => [
    left * by,
    top * by,
    right * by,
    bottom * by,
  ];
  const border = (own: Border | undefined) =>
    own === undefined ? undefined : { ...own, width: own.width * by };
  const borders = ({ top, bottom, start, end }: Borders): Borders => ({
    ...{ top: border(top), bottom: border(bottom), start: border(start), end: border(end) },
  });
  const run = (own: Run): Run => ({
    ...own,
    size: own.size * by,
    ...(own.rise === undefined ? {} : { rise: own.rise * by }),
  });
  const text = (own: TextLayout): TextLayout => ({
    ...own,
    box: box(own.box),
    indentStart: own.indentStart * by,
    indentEnd: own.indentEnd * by,
    firstLine: own.firstLine * by,
    lineHeight: own.lineHeight * by,
    tabs: own.tabs.map((tab) => ({ ...tab, at: tab.at * by })),
    ...(own.borders === undefined ? {} : { borders: borders(own.borders) }),
  });
  const withText = <Own extends { readonly runs: readonly Run[]; readonly layout?: TextLayout }>(
    own: Own,
  ): Own => ({
    ...own,
    runs: own.runs.map(run),
    ...(own.layout === undefined ? {} : { layout: text(own.layout) }),
  });
  const block = <Own extends Block>(own: Own): Own => {
    const inside: Block = own;
    switch (inside.kind) {
      case 'heading':
      case 'paragraph':
        return withText(inside) as Own;
      case 'list':
        return {
          ...inside,
          items: inside.items.map((item) => ({
            ...withText(item),
            ...(item.labelRun === undefined ? {} : { labelRun: run(item.labelRun) }),
            ...(item.textAt === undefined ? {} : { textAt: item.textAt * by }),
          })),
        } as Block as Own;
      case 'picture':
        return { ...inside, box: box(inside.box) } as Block as Own;
      case 'rule':
        return { ...inside, box: box(inside.box), width: inside.width * by } as Block as Own;
      case 'table':
        return {
          ...inside,
          ...(inside.layout === undefined
            ? {}
            : {
                layout: {
                  ...inside.layout,
                  box: box(inside.layout.box),
                  rowHeights: inside.layout.rowHeights.map((height) => height * by),
                },
              }),
          rows: inside.rows.map((cells) =>
            cells.map((cell) => ({
              ...cell,
              blocks: cell.blocks.map(block),
              ...(cell.look === undefined
                ? {}
                : {
                    look: {
                      ...cell.look,
                      borders: borders(cell.look.borders),
                      padding: {
                        top: cell.look.padding.top * by,
                        bottom: cell.look.padding.bottom * by,
                        start: cell.look.padding.start * by,
                        end: cell.look.padding.end * by,
                      },
                    },
                  }),
            })),
          ),
        } as Block as Own;
    }
  };
  return {
    ...document,
    pages: document.pages.map((page) => ({
      ...page,
      width: page.width * by,
      height: page.height * by,
      sections: page.sections.map((section) => ({
        ...section,
        blocks: section.blocks.map(block),
        ...(section.places === undefined ? {} : { places: section.places.map(box) }),
      })),
      ...(page.layout === undefined
        ? {}
        : { layout: { ...page.layout, content: box(page.layout.content) } }),
    })),
    ...(document.furniture === undefined
      ? {}
      : {
          furniture: new Map(
            [...document.furniture].map(([number, own]) => [
              number,
              { ...own, box: box(own.box), blocks: own.blocks.map(block) },
            ]),
          ),
        }),
  };
}
