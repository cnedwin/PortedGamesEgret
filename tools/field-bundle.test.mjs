import test from 'node:test';
import { checkFieldBundle, titles } from './field-bundle.mjs';

for (const title of titles) {
  test(title + ' startup matches the engine map, source files and HTML entry', () => {
    checkFieldBundle(title);
  });
}
