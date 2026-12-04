// T01 acceptance: no runtime request to another host, fonts included (Architecture §3).
// Scans the app entry and all source files for absolute URLs.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
// XML namespace identifiers are not network requests.
const ALLOWED = [/^http:\/\/www\.w3\.org\//];
const URL_PATTERN = /\bhttps?:\/\/[^\s'"`)<>]+/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  });
}

describe('no external hosts at runtime', () => {
  it('index.html and src/ contain no absolute URLs', () => {
    const files = [join(ROOT, 'index.html'), ...sourceFiles(join(ROOT, 'src'))];
    const offenders = files.flatMap((file) =>
      (readFileSync(file, 'utf8').match(URL_PATTERN) ?? [])
        .filter((url) => !ALLOWED.some((ok) => ok.test(url)))
        .map((url) => `${file.slice(ROOT.length + 1)}: ${url}`),
    );
    expect(offenders).toEqual([]);
  });
});
