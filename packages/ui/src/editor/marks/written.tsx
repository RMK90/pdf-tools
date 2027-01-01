import type { FileWords } from '@pdf-tools/pdf-core';
import { useLanguage } from '../../text.tsx';

/** Who wrote something and when, as the file says it, and the words. Nobody has checked either. */
export function Written({
  of: { text, author, date },
  isNamed = false,
}: {
  readonly of: FileWords;
  /** Only the name and the date. */
  readonly isNamed?: boolean;
}) {
  const { locale } = useLanguage();
  const when = date === undefined ? undefined : new Date(date);
  const said = [
    ...(author === undefined ? [] : [<bdi key="author">{author}</bdi>]),
    ...(when === undefined || Number.isNaN(when.getTime())
      ? []
      : [
          <time key="date" dateTime={date}>
            {new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, {
              dateStyle: 'medium',
            }).format(when)}
          </time>,
        ]),
  ];
  return (
    <>
      {said.length > 0 && <span class="mark-by">{said}</span>}
      {!isNamed && text !== '' && (
        <span class="mark-text" dir="auto">
          {text}
        </span>
      )}
    </>
  );
}
