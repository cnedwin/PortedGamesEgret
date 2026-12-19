import test from 'node:test';
import { games, check } from './blitz-bundle.mjs';

for (const game of games) test(game + ' ships the current source and engine', () => check(game));
