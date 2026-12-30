import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/**
 * The engine, which is asked for each picture once in all runs: what it said is kept in a file. So a count
 * after a change of the rules takes seconds. Take the files away after a change of what the engine is asked.
 */
export function kept(engine, file) {
  const known = new Map(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);
  let isNew = false;
  const once = (name) => (picture, dpi) => {
    const { width, height, dots } = picture;
    const key = createHash('sha1')
      .update(`${name} ${width} ${height} ${dpi} `)
      .update(dots)
      .digest('base64');
    if (!known.has(key)) {
      known.set(key, engine[name](picture, dpi));
      isNew = true;
    }
    return structuredClone(known.get(key));
  };
  return {
    engine: {
      hasOneLanguage: engine.hasOneLanguage,
      canReadNumbers: engine.canReadNumbers,
      read: once('read'),
      readNumber: once('readNumber'),
      readWords: once('readWords'),
    },
    save: () => {
      if (isNew) writeFileSync(file, JSON.stringify([...known]));
    },
  };
}
