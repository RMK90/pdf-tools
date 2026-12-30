import { TablesReading } from './xlsx/reading.ts';

/** For writing Excel files. With "moreText" in one worker file, in builds that have the tool. */
export const moreExcel = {
  readTables: (...document: ConstructorParameters<typeof TablesReading>) =>
    new TablesReading(...document),
};
export type ExcelEngine = typeof moreExcel;
