import { describe, expect, test } from 'bun:test';
import {
  collectAllTags,
  countWords,
  createExcerpt,
  formatIsoDate,
  getEntrySummary,
  hasSubheading,
  normalizeTags,
  shouldCollapseEntry,
  sortEntriesNewestFirst,
  stripFencedCodeBlocks,
  stripMarkdown,
} from '../src/lib/entries';

describe('stripFencedCodeBlocks', () => {
  test('removes backtick and tilde fenced blocks while keeping surrounding prose', () => {
    const input = [
      'Before code.',
      '```bash',
      '## not a heading',
      'echo hello world',
      '```',
      'Middle prose.',
      '~~~yaml',
      'key: value',
      '~~~',
      'After code.',
    ].join('\n');

    const result = stripFencedCodeBlocks(input);
    expect(result).toContain('Before code.');
    expect(result).toContain('Middle prose.');
    expect(result).toContain('After code.');
    expect(result).not.toContain('not a heading');
    expect(result).not.toContain('key: value');
  });

  test('handles unclosed fenced code block without throwing', () => {
    const input = 'Intro line.\n```ts\nconst x = 1;\nconst y = 2;';
    expect(stripFencedCodeBlocks(input)).toBe('Intro line.');
  });
});

describe('countWords', () => {
  test('counts whitespace-separated tokens and returns 0 for empty input', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n\t  ')).toBe(0);
    expect(countWords('Short note about Go.')).toBe(4);
  });
});

describe('hasSubheading', () => {
  test('detects H2 through H6 headings in prose', () => {
    expect(hasSubheading('## Section')).toBe(true);
    expect(hasSubheading('###### Deep section')).toBe(true);
  });

  test('ignores H1 headings and hashes inside fenced code blocks', () => {
    expect(hasSubheading('# Title only')).toBe(false);
    expect(hasSubheading('Short intro.\n\n```sh\n## shell comment\n```\nDone.')).toBe(false);
    expect(hasSubheading('Inline #hashtag is not a heading.')).toBe(false);
  });
});

describe('shouldCollapseEntry', () => {
  test('keeps short prose inline even with large fenced code block and ## comments', () => {
    const longSnippet = Array.from({ length: 140 }, (_, i) => `item_${i}`).join(' ');
    const body = `Found a neat trick today.\n\n\`\`\`bash\n## comment inside code\n${longSnippet}\n\`\`\``;
    expect(shouldCollapseEntry({ body })).toBe(false);
  });

  test('collapses when explicit excerpt is provided', () => {
    expect(shouldCollapseEntry({ body: 'Tiny note.', excerpt: 'Custom summary.' })).toBe(true);
  });

  test('collapses when prose exceeds 120 words', () => {
    const exactly120 = Array.from({ length: 120 }, () => 'word').join(' ');
    const exactly121 = Array.from({ length: 121 }, () => 'word').join(' ');
    expect(shouldCollapseEntry({ body: exactly120 })).toBe(false);
    expect(shouldCollapseEntry({ body: exactly121 })).toBe(true);
  });

  test('collapses when prose contains an H2+ heading', () => {
    expect(shouldCollapseEntry({ body: 'Intro.\n\n## Details\nShort text.' })).toBe(true);
  });
});

describe('stripMarkdown & createExcerpt', () => {
  test('strips inline markdown syntax cleanly', () => {
    const input = 'Read the [Astro docs](https://astro.build) for **fast** `static` builds and *zero* JS.';
    expect(stripMarkdown(input)).toBe('Read the Astro docs for fast static builds and zero JS.');
  });

  test('picks first non-empty plain-text paragraph skipping headings and images', () => {
    const input = [
      '# Ignored H1',
      '',
      '![preview](https://example.com/pic.png)',
      '',
      'If you are using [Windows](https://example.com) and Linux together, this note helps.',
      '',
      'Second paragraph should not appear.',
    ].join('\n');

    expect(createExcerpt(input)).toBe(
      'If you are using Windows and Linux together, this note helps.'
    );
  });

  test('truncates long paragraphs cleanly at word boundary with ellipsis', () => {
    const input = 'word '.repeat(60).trim();
    const result = createExcerpt(input, 40);
    expect(result.endsWith('…')).toBe(true);
    expect(result.length).toBeLessThanOrEqual(41);
  });

  test('returns empty string for empty or code-only body', () => {
    expect(createExcerpt('')).toBe('');
    expect(createExcerpt('```js\nconst a = 1;\n```')).toBe('');
  });

  test('getEntrySummary prefers explicit excerpt over auto-generated excerpt', () => {
    expect(getEntrySummary({ body: 'Body paragraph.', excerpt: 'Manual summary.' })).toBe(
      'Manual summary.'
    );
    expect(getEntrySummary({ body: 'Body paragraph.' })).toBe('Body paragraph.');
  });
});

describe('dates, tags, and sorting', () => {
  test('formatIsoDate formats UTC YYYY-MM-DD', () => {
    expect(formatIsoDate(new Date('2021-07-03T00:00:00.000Z'))).toBe('2021-07-03');
  });

  test('normalizeTags trims, lowercases, and deduplicates tags', () => {
    expect(normalizeTags([' Windows ', 'terminal', 'WINDOWS', '', 'PowerShell'])).toEqual([
      'windows',
      'terminal',
      'powershell',
    ]);
  });

  test('collectAllTags returns sorted unique normalized tags across entries', () => {
    const tags = collectAllTags([
      { tags: ['Terminal', 'go'] },
      { tags: ['windows', 'go'] },
    ]);
    expect(tags).toEqual(['go', 'terminal', 'windows']);
  });

  test('sortEntriesNewestFirst sorts descending by date and breaks ties by id ascending', () => {
    const sorted = sortEntriesNewestFirst([
      { id: 'older', date: new Date('2021-07-03') },
      { id: 'b-same', date: new Date('2026-12-26') },
      { id: 'a-same', date: new Date('2026-12-26') },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(['a-same', 'b-same', 'older']);
  });
});
