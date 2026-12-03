import assert from 'node:assert/strict';
import test from 'node:test';
import { exactGroupCovers, groupBoards, links, type GroupBoard } from '../src/core/connection-puzzles';
import * as de from '../src/i18n/connection-puzzles.de';
import * as en from '../src/i18n/connection-puzzles.en';

test('both difficulties have distinct sourced links and one intended answer in each language', () => {
  for (const [id, link] of Object.entries(links)) {
    assert.equal(new Set(link.terms).size, 4);
    assert.ok(link.sources.length);
    assert.ok(link.sources.every(source => new URL(source).protocol === 'https:'));
    for (const language of [de, en]) {
      const { prompt, hint, answer, alternatives, reason } = language.connectionLinks[id as keyof typeof links];
      assert.equal(new Set([answer, ...alternatives]).size, 4);
      assert.ok(prompt.length > 10 && hint.length > 10 && reason.length > 10);
    }
  }
  for (const difficulty of ['standard', 'expert'])
    assert.ok(Object.values(links).filter(link => link.difficulty === difficulty).length >= 2);
});

test('each board has sixteen unique evidenced terms and exactly one complete grouping', () => {
  for (const [id, board] of Object.entries(groupBoards)) {
    assert.equal(new Set(board.entries.map(entry => entry.id)).size, 16);
    assert.equal(new Set(board.groups).size, 4);
    assert.ok(board.entries.every(entry => new URL(entry.source).protocol === 'https:'));
    for (const locale of ['de', 'en'] as const) {
      assert.equal(new Set(board.entries.map(entry => entry.term[locale])).size, 16);
      const editor = locale === 'de' ? de : en;
      assert.ok(editor.connectionBoards[id as keyof typeof groupBoards]);
      for (const relation of board.groups) {
        assert.equal(board.entries.filter(entry => entry.relations.includes(relation)).length, 4);
        assert.ok(editor.connectionGroups[relation].reason.length > 10);
      }
    }
    assert.equal(exactGroupCovers(board), 1);
  }
});

test('the cover check detects a second complete solution and an ungroupable term', () => {
  const { groups, entries } = groupBoards.instruments;
  const ambiguous: GroupBoard = {
    ...groupBoards.instruments,
    entries: entries.map((entry, index) => ({
      ...entry, relations: index === 0 || index === 4 ? [groups[0], groups[1]] : entry.relations,
    })),
  };
  assert.equal(exactGroupCovers(ambiguous), 2);
  assert.equal(exactGroupCovers({ ...ambiguous, entries: entries.map((entry, index) =>
    index === 0 ? { ...entry, relations: [] } : entry) }), 0);
});
