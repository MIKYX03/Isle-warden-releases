// Entries of this list are only added. For every change since the beginning: RELEASES.md must still start with exactly the
// text it had before, and a page in releases/ must stay as it is. Run by .github/workflows/only-added.yml.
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

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const filesAt = (commit) => Object.fromEntries(git('ls-tree', '-r', '-z', '--name-only', commit).split('\0').filter(isEntry).map((f) => [f, git('show', `${commit}:${f}`)]));

/** Every change from the first commit on. */
export function checkHistory() {
  const bad = [];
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
