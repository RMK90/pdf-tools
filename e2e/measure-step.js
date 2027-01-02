/*
 * Looks at one step of a tool, inside its frame, for "scripts/design/tool-steps/steps.ts" and the browser tests. It is run there as it
 * stands here, so it is a script of the browser. It knows sizes and places, and not what looks right.
 */
(() => {
  const SMALLEST = 44;
  const SMALLEST_TEXT = 12;
  const MOST = 160;
  const MAIN = '[data-action=start], #tool a[download][data-kind=main], [data-save-all]';
  const CONTROLS =
    'button, a[href], summary, select, textarea, input:not([type=hidden]), [role=gridcell], [role=tab]';
  const root = document.documentElement;
  const before = [...document.querySelectorAll('*')]
    .filter((box) => box.scrollTop !== 0 || box.scrollLeft !== 0)
    .map((box) => [box, box.scrollTop, box.scrollLeft]);

  const isSeen = (element) => {
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const { width, height } = element.getBoundingClientRect();
    return width > 2 && height > 2;
  };
  const nameOf = (element) => {
    const own = element.getAttribute('aria-label') ?? element.getAttribute('title');
    const words =
      (own ?? element.textContent ?? '').trim() || (element.parentElement?.className ?? '');
    const sort = element.classList[0] ?? element.tagName.toLowerCase();
    return `${sort} "${words.replace(/\s+/g, ' ').slice(0, 32)}"`;
  };
  const styleOf = (element) => getComputedStyle(element);
  const scrolls = (element, axis) =>
    /auto|scroll/.test(axis === 'x' ? styleOf(element).overflowX : styleOf(element).overflowY);
  const unique = (found) => [...new Set(found)];

  /** How far what answers to a press reaches from the middle of a control. */
  const reach = (target) => {
    target.scrollIntoView({ block: 'center', inline: 'center' });
    const { left, top, width, height } = target.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const isOwn = (dx, dy) => {
      const hit = document.elementFromPoint(x + dx, y + dy);
      return hit !== null && (target.contains(hit) || hit.closest('label') === target);
    };
    if (!isOwn(0, 0)) return undefined;
    const walk = (dx, dy) => {
      let far = 0;
      while (far < SMALLEST && isOwn(dx * (far + 1), dy * (far + 1))) far++;
      return far;
    };
    return [walk(-1, 0) + walk(1, 0) + 1, walk(0, -1) + walk(0, 1) + 1];
  };

  // What lies over the tool is all there is for as long as it is open.
  const top = document.querySelector('dialog[open]') ?? document;
  const targets = unique(
    [...top.querySelectorAll(CONTROLS)].map((control) => control.closest('label') ?? control),
  ).filter(isSeen);
  const small = [];
  const covered = [];
  for (const target of targets.slice(0, MOST)) {
    // A link inside of a sentence is as high as its line, and a field of a form as large as the file says.
    if (target.matches('p a, .form-control')) continue;
    const size = reach(target);
    if (size === undefined) covered.push(nameOf(target));
    else if (Math.min(...size) < SMALLEST - 1) small.push(`${nameOf(target)} ${size.join('x')}`);
  }
  root.scrollTo(0, 0);
  for (const [box, top, left] of before) box.scrollTo(left, top);

  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { parentElement: parent, textContent } = walker.currentNode;
    if (parent === null || textContent.trim() === '' || !isSeen(parent)) continue;
    // What lies on a page of a document is as large as it will be there.
    if (parent.closest('.stage, script, style') !== null) continue;
    const size = parseFloat(styleOf(parent).fontSize);
    if (size < SMALLEST_TEXT) texts.push(`${nameOf(parent)} ${String(size)}px`);
  }

  const all = [...document.querySelectorAll('#tool *')].filter(isSeen);
  const isCut = (element) => {
    for (let box = element.parentElement; box !== null; box = box.parentElement)
      if (styleOf(box).overflowX !== 'visible') return true;
    return false;
  };
  const beyond = all.filter((element) => {
    const { left, right } = element.getBoundingClientRect();
    return (left < -1 || right > innerWidth + 1) && !isCut(element);
  });
  const sideways = all.filter(
    (box) =>
      scrolls(box, 'x') && box.scrollWidth > box.clientWidth + 1 && !box.matches('.stage-scroller'),
  );
  const shortened = all.filter(
    (box) => styleOf(box).textOverflow === 'ellipsis' && box.scrollWidth > box.clientWidth + 1,
  );
  const scrolling = [root, ...all].filter(
    (box) =>
      box.scrollHeight > box.clientHeight + 1 &&
      (box === root ? styleOf(box).overflowY !== 'hidden' : scrolls(box, 'y')),
  );
  const main = [...document.querySelectorAll(MAIN)].find(isSeen);
  const place = main?.getBoundingClientRect();
  return {
    small: unique(small),
    covered: unique(covered),
    texts: unique(texts),
    beyond: unique(beyond.map(nameOf)).slice(0, 6),
    widerBy: Math.max(0, root.scrollWidth - innerWidth),
    sideways: unique(sideways.map(nameOf)),
    shortened: unique(shortened.map(nameOf)),
    scrolling: scrolling.map((box) =>
      box === root ? 'the page' : (box.classList[0] ?? box.tagName),
    ),
    main:
      main === undefined || place === undefined
        ? 'none'
        : place.top >= -1 && place.bottom <= innerHeight + 1
          ? 'seen'
          : `${String(Math.round(place.top))} to ${String(Math.round(place.bottom))} of ${String(innerHeight)}`,
    /** What can be pressed, to see whether a choice changed it. */
    controls: targets.length,
    height: root.scrollHeight,
  };
})();
