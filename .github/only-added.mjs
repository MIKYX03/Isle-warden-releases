// Entries of this list are only added. For every change since the beginning: RELEASES.md must still start with exactly the
// text it had before, and a page in releases/ must stay as it is. Run by .github/workflows/only-added.yml.
// 0.1.17 (owner review PACK-1): and a file name is listed once, with one hash: no second row, no second page, no other hash for a
// name that is listed already (a correction goes into CORRECTIONS.md, never into the list). Limit (PACK-5): this check can be rewritten
// together with the history it checks; what really keeps old entries is the repo's ruleset (no force push, no deleting the branch).
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const LIST = 'RELEASES.md';
const isEntry = (file) => file === LIST || /^releases\/.+\.md$/.test(file);

/** What was changed or removed between two states ({ file: text }): one sentence each. */
export function brokenEntries(before, after) {
  const out = [];
  for (const [file, text] of Object.entries(before).filter(([f]) => isEntry(f))) {
    if (!(file in after)) out.push(`${file} was removed`);
    else if (file === LIST ? !after[file].startsWith(text.trimEnd()) : after[file] !== text) out.push(`${file}: an old entry was changed or removed`);
    else if (file === LIST && after[file] !== text && !/^\s*(\n|$)/.test(after[file].slice(text.trimEnd().length))) out.push(`${file}: the last old entry was changed`);
  }
  return out;
}

const ROW = /^\| ([^|]+) \| [^|]+ \| ([^|]+) \| \d+ \| `([0-9a-f]{64})` \|$/gm;
/** What is wrong with the list as it stands now ({ file: text }): one sentence each. A name is listed once in RELEASES.md and once in its page, with the same hash. */
export function duplicateProblems(files) {
  const out = [];
  const seen = { list: new Map(), pages: new Map() };
  const hashes = new Map();
  const byEntry = { list: new Map(), pages: new Map() };
  for (const [file, text] of Object.entries(files).filter(([f]) => isEntry(f))) {
    const page = file === LIST ? null : file.slice('releases/'.length, -'.md'.length);
    const where = page === null ? 'list' : 'pages';
    for (const [, entry, name, hash] of String(text).matchAll(ROW)) {
      const key = name.trim().toLowerCase();
      if (page !== null && entry.trim() !== page) out.push(`${file}: the row of ${name.trim()} says ${entry.trim()}, not ${page}`);
      if (seen[where].has(key)) out.push(`${name.trim()} is listed twice (${seen[where].get(key)}, ${file})`);
      seen[where].set(key, file);
      if (hashes.has(key) && hashes.get(key) !== hash) out.push(`${name.trim()} is listed with two different hashes`);
      hashes.set(key, hash);
      const group = byEntry[where];
      group.set(entry.trim(), new Map([...(group.get(entry.trim()) ?? []), [key, hash]]));
    }
  }
  for (const [entry, rows] of byEntry.pages) {
    const inList = byEntry.list.get(entry);
    if (inList && ([...rows].some(([k, h]) => inList.get(k) !== h) || [...inList].some(([k]) => !rows.has(k)))) out.push(`${entry}: RELEASES.md and its page do not list the same files`);
  }
  return [...new Set(out)];
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const filesAt = (commit) => Object.fromEntries(git('ls-tree', '-r', '-z', '--name-only', commit).split('\0').filter(isEntry).map((f) => [f, git('show', `${commit}:${f}`)]));

/** Every change from the first commit on. */
export function checkHistory() {
  const bad = [];
  bad.push(...duplicateProblems(filesAt('HEAD')));
  for (const line of git('rev-list', '--reverse', '--parents', 'HEAD').trim().split('\n')) {
    const [commit, ...parents] = line.split(' ');
    for (const parent of parents) bad.push(...brokenEntries(filesAt(parent), filesAt(commit)).map((t) => `${commit.slice(0, 10)}: ${t}`));
  }
  return bad;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = checkHistory();
  if (process.env.FORCED === 'true') bad.unshift('the history was overwritten (forced push)');
  if (bad.length) {
    console.error(`Old entries were changed or removed:\n${bad.join('\n')}`);
    process.exit(1);
  }
  console.log('OK: entries were only added.');
}
