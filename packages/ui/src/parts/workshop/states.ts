/**
 * Shows a part as it looks under the pointer or with the focus, without either. Every style for ":hover" and
 * ":focus-visible" gets a second one right behind it, for elements in something with `data-show`.
 */
const SHOWN = {
  ':focus-within': ':has([data-show~=focus])',
  ':hover': '[data-show~=hover]',
  ':focus-visible': '[data-show~=focus]',
} as const;

const isGroup = (rule: CSSRule): rule is CSSGroupingRule => 'insertRule' in rule;

function addTo(rules: CSSGroupingRule | CSSStyleSheet): void {
  for (let at = rules.cssRules.length - 1; at >= 0; at--) {
    const rule = rules.cssRules[at];
    if (rule instanceof CSSStyleRule) {
      if (!rule.selectorText.includes('part-')) continue;
      let selector = rule.selectorText;
      for (const [state, shown] of Object.entries(SHOWN))
        selector = selector.replaceAll(state, shown);
      if (selector !== rule.selectorText)
        rules.insertRule(`${selector} { ${rule.style.cssText} }`, at + 1);
    } else if (rule !== undefined && isGroup(rule)) addTo(rule);
  }
}

export function showStates(): void {
  for (const sheet of document.styleSheets) {
    // One of another origin, such as an extension adds, can't be read.
    try {
      addTo(sheet);
    } catch {
      continue;
    }
  }
}
