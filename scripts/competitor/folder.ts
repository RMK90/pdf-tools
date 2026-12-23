import path from 'node:path';
import { parseArgs } from 'node:util';

/** The folder of the test. Git ignores all of it. */
export function openFolder() {
  const { values } = parseArgs({
    options: {
      quick: { type: 'boolean', default: false },
      folder: { type: 'string', default: path.join(import.meta.dirname, '../../competitor-test') },
    },
  });
  const at = (...names: string[]) => path.join(values.folder, ...names);
  return {
    isQuick: values.quick,
    root: values.folder,
    inputs: at('inputs'),
    record: at('record.csv'),
    report: at('report.md'),
    sites: at('sites.json'),
    results: (site: string, task: string) => at('results', site, task),
  };
}
