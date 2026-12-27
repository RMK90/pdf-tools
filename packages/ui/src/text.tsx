import {
  createPartsTranslator,
  createTranslator,
  type Locale,
  type MessagePart,
  type Translate,
} from '@pdf-tools/i18n/words';
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useMemo } from 'preact/hooks';
import { useMedia } from './media.ts';

interface Language {
  readonly locale: Locale;
  /** For attributes and plain text. Wrap file names in "isolate". */
  readonly t: Translate;
  /** For HTML. Show the result with Parts. */
  readonly parts: ReturnType<typeof createPartsTranslator>;
  /** People point with a finger. */
  readonly isTouch: boolean;
}

const LanguageContext = createContext<Language | undefined>(undefined);

export function LanguageProvider(props: { locale: Locale; children: ComponentChildren }) {
  const { locale } = props;
  const isTouch = useMedia('(pointer: coarse)');
  const language = useMemo(
    () => ({
      locale,
      t: createTranslator(locale, { isTouch }),
      parts: createPartsTranslator(locale, { isTouch }),
      isTouch,
    }),
    [locale, isTouch],
  );
  return <LanguageContext.Provider value={language}>{props.children}</LanguageContext.Provider>;
}

export function useLanguage(): Language {
  const language = useContext(LanguageContext);
  if (language === undefined) throw new Error('Used outside of LanguageProvider');
  return language;
}

/** Inserted values may run in another direction than the sentence around them. */
export function Parts({ of }: { of: readonly MessagePart[] }) {
  return (
    <>
      {of.map(({ type, text }, index) => (type === 'value' ? <bdi key={index}>{text}</bdi> : text))}
    </>
  );
}
