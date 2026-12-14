/**
 * List every tag used in blog + vibe posts, with counts and the posts using it.
 * Usage: npm run tags            (all tags)
 *        npm run tags -- python  (only posts tagged "python")
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const COLLECTIONS = ['src/content/blog', 'src/content/vibe'];

/** Pull the `tags:` list out of a file's frontmatter (inline [a, b] or "- a" lines). */
function readTags(text: string): string[] {
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return [];
  const lines = fm[1].split(/\r?\n/);
  const i = lines.findIndex((l) => /^tags\s*:/.test(l));
  if (i === -1) return [];
  const clean = (s: string) => s.trim().replace(/^["']|["']$/g, '');
  const inline = lines[i].replace(/^tags\s*:/, '').trim();
  if (inline.startsWith('[')) {
    return inline
      .replace(/^\[|\]$/g, '')
      .split(',')
      .map(clean)
      .filter(Boolean);
  }
  const tags: string[] = [];
  for (const l of lines.slice(i + 1)) {
    const m = l.match(/^\s*-\s*(.+)$/);
    if (!m) break;
    tags.push(clean(m[1]));
  }
  return tags;
}

const byTag = new Map<string, string[]>();
const untagged: string[] = [];

for (const dir of COLLECTIONS) {
  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => /\.mdx?$/.test(f));
  } catch {
    continue;
  }
  for (const f of files) {
    const label = path.join(path.basename(dir), f) + (f.startsWith('_') ? '  (hidden/draft)' : '');
    const tags = readTags(readFileSync(path.join(dir, f), 'utf8'));
    if (tags.length === 0) untagged.push(label);
    for (const t of tags) byTag.set(t, [...(byTag.get(t) ?? []), label]);
  }
}

const filter = process.argv[2]?.toLowerCase();
const sorted = [...byTag.entries()]
  .filter(([t]) => !filter || t.toLowerCase() === filter)
  .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

console.log(`\n${sorted.length} tag(s)\n`);
for (const [tag, posts] of sorted) {
  console.log(`${String(posts.length).padStart(3)}  ${tag}`);
  for (const p of posts) console.log(`       - ${p}`);
}

if (!filter) {
  // Flag tags that differ only by case/punctuation (e.g. "Machine-Learning" vs "machine_learning").
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const groups = new Map<string, string[]>();
  for (const t of byTag.keys()) groups.set(norm(t), [...(groups.get(norm(t)) ?? []), t]);
  const dupes = [...groups.values()].filter((g) => g.length > 1);
  if (dupes.length) {
    console.log('\nPossible duplicates:');
    for (const g of dupes) console.log(`  ${g.join('  vs  ')}`);
  }
  const once = sorted.filter(([, p]) => p.length === 1).map(([t]) => t);
  if (once.length) console.log(`\nUsed only once (${once.length}): ${once.join(', ')}`);
  if (untagged.length) console.log(`\nNo tags: ${untagged.join(', ')}`);
}
console.log('');
