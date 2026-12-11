#!/usr/bin/env node
// Prints the CHANGELOG section for one version, so the GitHub release body and
// the updater manifests all carry the same curated notes.

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const USAGE = `Usage:
  node scripts/release-notes.mjs --version 1.0.5 \\
    [--changelog CHANGELOG.md] [--summary] [--out release-notes.md]

--summary keeps one sentence for the in-app update prompt, which shows the
notes as plain text; the GitHub release body keeps the full Markdown.`;

function parseArgs(argv) {
  const options = { changelog: 'CHANGELOG.md', summary: false };
  const valued = new Set(['version', 'changelog', 'out']);
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      console.log(USAGE);
      process.exit(0);
    }
    if (argument === '--summary') {
      options.summary = true;
      continue;
    }
    if (!argument.startsWith('--')) {
      throw new Error(`unexpected argument: ${argument}`);
    }
    const name = argument.slice(2);
    if (!valued.has(name)) {
      throw new Error(`unknown option: ${argument}`);
    }
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`missing value for ${argument}`);
    }
    options[name] = value;
    index += 1;
  }
  return options;
}

function notesFor(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start < 0) {
    throw new Error(`CHANGELOG has no section for ${version}`);
  }
  let end = lines.findIndex((line, index) => index > start && line.startsWith('## ['));
  if (end < 0) {
    end = lines.length;
  }
  const notes = lines
    .slice(start + 1, end)
    .join('\n')
    .trim();
  if (!notes) {
    throw new Error(`the CHANGELOG section for ${version} is empty`);
  }
  return `${notes}\n`;
}

function toPlain(markdown) {
  return markdown
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^#+\s*/, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1'),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** One sentence for the update prompt: the first bullet, markdown stripped. */
function summarize(markdown, version) {
  const section = notesFor(markdown, version);
  const bullet = section.split(/\r?\n/).find((line) => line.startsWith('- '));
  const text = toPlain((bullet ?? section).replace(/^-\s*/, ''));
  const sentence = text.match(/^(.+?[.!?。！？])(?:\s|$)/);
  return `${sentence ? sentence[1] : text}\n`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options.version) {
    throw new Error('missing --version');
  }
  const markdown = fs.readFileSync(options.changelog, 'utf8');
  const notes = options.summary
    ? summarize(markdown, options.version)
    : notesFor(markdown, options.version);
  if (options.out) {
    const target = path.resolve(options.out);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, notes);
    console.log(`wrote ${target} for ${options.version}`);
    return;
  }
  process.stdout.write(notes);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error(USAGE);
  process.exit(1);
}
