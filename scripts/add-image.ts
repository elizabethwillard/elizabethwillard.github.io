/**
 * Copy an image into src/assets/<post>/ and print the Markdown line to paste.
 * Usage: npm run img -- <image-file> <post-name> ["alt text"]
 * Example: npm run img -- ~/Downloads/board.jpg flipper_zero_review "Flipper board"
 *
 * Images in src/assets are resized/compressed by Astro at build time.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [src, postArg, altArg] = process.argv.slice(2);

if (!src || !postArg) {
  console.error('Usage: npm run img -- <image-file> <post-name> ["alt text"]');
  process.exit(1);
}

const srcPath = path.resolve(src.replace(/^~(?=\/)/, os.homedir()));
if (!existsSync(srcPath)) {
  console.error(`Image not found: ${srcPath}`);
  process.exit(1);
}

const post = path.basename(postArg).replace(/\.mdx?$/, '');
const ext = path.extname(srcPath).toLowerCase();
const base = path
  .basename(srcPath, path.extname(srcPath))
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');
const fileName = `${base || 'image'}${ext}`;

const destDir = path.resolve('src/assets', post);
const destPath = path.join(destDir, fileName);
if (existsSync(destPath)) {
  console.error(`Already exists: src/assets/${post}/${fileName} (rename the file and retry)`);
  process.exit(1);
}

mkdirSync(destDir, { recursive: true });
copyFileSync(srcPath, destPath);

const alt = altArg ?? base.replace(/-/g, ' ');
console.log(`\nCopied to src/assets/${post}/${fileName}`);
console.log('Paste this into your post:\n');
console.log(`![${alt}](../../assets/${post}/${fileName})\n`);
