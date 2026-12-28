import { describe, expect, it } from 'vitest';
import {
  chosenThings,
  countOf,
  dateIn,
  entriesOf,
  groups,
  inspectProblem,
  lookedFor,
  mayKeep,
  nameOf,
  saysNothing,
  stayingThings,
  type Inspection,
} from './inspect-report.ts';
import { things } from '@pdf-tools/pdf-core';

const found = (over: Partial<Inspection> = {}): Inspection => ({
  findings: [
    { thing: 'hidden-text', text: 'a', page: 0 },
    { thing: 'hidden-text', text: 'b', page: 4 },
    { thing: 'web-links', text: 'https://example.com', count: 3 },
    { thing: 'answers', text: 'Yes', name: 'agree' },
    { thing: 'faint-text', text: 'pale', page: 1 },
    { thing: 'shown-layers', text: 'Layer' },
  ],
  more: { 'web-links': 7 },
  isSigned: false,
  looked: 5,
  pages: 5,
  ...over,
});

describe('the report of what pages do not show', () => {
  it('counts kinds of things, and neither guesses nor what everyone sees', () => {
    expect(countOf(found())).toBe(2);
    expect(countOf(found({ findings: [] }))).toBe(0);
  });

  it('shows everything that the engine looks for in one place', () => {
    const shown = Object.values(groups).flat();
    expect(new Set(shown).size).toBe(shown.length);
    expect(things.filter((thing) => !shown.includes(thing))).toEqual([]);
    expect(lookedFor).toHaveLength(things.length - 3);
  });

  it('counts what is not listed too', () => {
    expect(entriesOf(found(), 'actions')).toMatchObject([{ kind: 'web-links', count: 10 }]);
    expect(entriesOf(found(), 'people')).toMatchObject([{ kind: 'hidden-text', count: 2 }]);
  });

  it('takes out what is ticked and there', () => {
    const options = { 'hidden-text': true, comments: true, 'web-links': false };
    expect(chosenThings(found(), options)).toEqual(['hidden-text']);
    const versions = found({ findings: [{ thing: 'versions', text: '', count: 1 }] });
    expect(chosenThings(versions, {})).toEqual(['versions']);
  });

  it('counts what the copy still holds', () => {
    expect(stayingThings(found(), { 'hidden-text': true })).toEqual([
      { thing: 'web-links', count: 10 },
      { thing: 'answers', count: 1 },
      { thing: 'faint-text', count: 1 },
    ]);
  });

  it('offers a copy that keeps a kind only while something else goes', () => {
    const options = { 'hidden-text': true, 'web-links': true };
    expect(mayKeep(found(), options, ['hidden-text'])).toBe(true);
    expect(mayKeep(found(), { 'hidden-text': true }, ['hidden-text'])).toBe(false);
    expect(mayKeep(found(), options, [])).toBe(false);
  });

  it('folds a property that says nothing about anyone', () => {
    const property = (name: string, text: string) =>
      saysNothing({ thing: 'properties', name, text });
    expect(property('Trapped', 'False')).toBe(true);
    expect(property('Author', 'Miriam')).toBe(false);
    expect(saysNothing({ thing: 'answers', name: 'agree', text: 'false' })).toBe(false);
  });

  it('folds what programs note for themselves, and not what names a person or a place', () => {
    const isFolded = (name: string, text = 'something') =>
      saysNothing({ thing: 'properties', name, text });
    for (const name of [
      'xmp:MetadataDate',
      'xap:MetadataDate',
      'xmpMM:DocumentID',
      'stEvt:changed',
      'stRef:instanceID',
      'pdfaProperty:description',
      'pdfuaid:part',
      'ExtensisFontSense:Checksum',
      'xmpGImg:image',
      'dc:format',
      'GTS_PDFXVersion',
    ])
      expect(isFolded(name), name).toBe(true);
    for (const name of [
      'Author',
      'Company',
      'xmp:CreateDate',
      'dc:rights',
      'photoshop:AuthorsPosition',
      'stRef:filePath',
      'desc:embeddedHref',
    ])
      expect(isFolded(name), name).toBe(false);
  });

  it('calls a property by a plain name, and never by the prefix of the file', () => {
    expect(nameOf('xmp:ModifyDate')).toEqual({ key: 'inspect.name.changed' });
    expect(nameOf('xap:ModifyDate')).toEqual({ key: 'inspect.name.changed' });
    expect(nameOf('pdf:CreationDate')).toEqual({ key: 'inspect.name.created' });
    expect(nameOf('dc:subject')).toEqual({ key: 'properties.keywords' });
    expect(nameOf('photoshop:AuthorsPosition')).toEqual({ text: 'AuthorsPosition' });
    expect(nameOf('Company')).toEqual({ text: 'Company' });
    // Under "Show all", for those who know them.
    expect(nameOf('xmpMM:DocumentID')).toEqual({ text: 'xmpMM:DocumentID' });
  });

  it('waits for the last page, and for something to do', () => {
    const options = { 'hidden-text': true };
    expect(inspectProblem(undefined, options)).toBe('inspect.wait');
    expect(inspectProblem(found({ looked: 4 }), options)).toBe('inspect.wait');
    expect(inspectProblem(found(), {})).toBe('inspect.nothing');
    expect(inspectProblem(found(), options)).toBeUndefined();
  });

  it('reads the dates of a file', () => {
    expect(dateIn("D:20240131093000+01'00'")?.toISOString()).toBe('2024-01-31T09:30:00.000Z');
    expect(dateIn('2024-01-31T09:30:00Z')?.toISOString()).toBe('2024-01-31T09:30:00.000Z');
    expect(dateIn('D:20240131')?.toISOString()).toBe('2024-01-31T00:00:00.000Z');
    expect(dateIn('yesterday')).toBeUndefined();
    expect(dateIn('D:99999999')).toBeUndefined();
  });
});
