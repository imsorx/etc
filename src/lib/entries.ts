const INLINE_WORD_LIMIT = 120;
const DEFAULT_EXCERPT_LENGTH = 180;

export function stripFencedCodeBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const output: string[] = [];
  let fenceChar: '`' | '~' | null = null;
  let fenceLength = 0;

  for (const line of lines) {
    const trimmed = line.trimStart();

    if (fenceChar === null) {
      const openMatch = /^(`{3,}|~{3,})/.exec(trimmed);
      if (openMatch?.[1]) {
        fenceChar = openMatch[1][0] as '`' | '~';
        fenceLength = openMatch[1].length;
        continue;
      }
      output.push(line);
      continue;
    }

    const closePattern = new RegExp(`^${fenceChar}{${fenceLength},}\\s*$`);
    if (closePattern.test(trimmed)) {
      fenceChar = null;
      fenceLength = 0;
    }
  }

  return output.join('\n');
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function hasSubheading(markdown: string): boolean {
  const prose = stripFencedCodeBlocks(markdown);
  return /^#{2,6}\s+/m.test(prose);
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function createExcerpt(
  markdown: string,
  maxLength: number = DEFAULT_EXCERPT_LENGTH
): string {
  const prose = stripFencedCodeBlocks(markdown);
  const blocks = prose.split(/\n{2,}/);

  for (const rawBlock of blocks) {
    const trimmed = rawBlock.trim();
    if (!trimmed) continue;
    if (/^#{1,6}\s+/.test(trimmed)) continue;
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) continue;
    if (/^([-*_]){3,}$/.test(trimmed)) continue;

    const plain = stripMarkdown(trimmed);
    if (!plain) continue;
    if (plain.length <= maxLength) return plain;

    const slice = plain.slice(0, maxLength);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
    return `${cut.replace(/[.,;:!?-]+$/, '')}…`;
  }

  return '';
}

export function shouldCollapseEntry(entry: {
  body: string;
  excerpt?: string | undefined;
}): boolean {
  if (entry.excerpt && entry.excerpt.trim().length > 0) return true;
  const prose = stripFencedCodeBlocks(entry.body);
  if (hasSubheading(prose)) return true;
  return countWords(prose) > INLINE_WORD_LIMIT;
}

export function getEntrySummary(
  entry: { body: string; excerpt?: string | undefined },
  maxLength: number = DEFAULT_EXCERPT_LENGTH
): string {
  if (entry.excerpt && entry.excerpt.trim().length > 0) {
    return entry.excerpt.trim();
  }
  return createExcerpt(entry.body, maxLength);
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of tags) {
    const tag = raw.trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    result.push(tag);
  }

  return result;
}

export function collectAllTags(entries: Array<{ tags: string[] }>): string[] {
  const tags = new Set<string>();
  for (const entry of entries) {
    for (const tag of normalizeTags(entry.tags)) {
      tags.add(tag);
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b));
}

export function sortEntriesNewestFirst<T extends { date: Date; id: string }>(
  entries: T[]
): T[] {
  return [...entries].sort((a, b) => {
    const diff = b.date.getTime() - a.date.getTime();
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}
