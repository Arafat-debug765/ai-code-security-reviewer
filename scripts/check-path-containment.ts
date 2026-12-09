/**
 * Regression check for resolveInsideRoot: scanned PRs must not be able to
 * make the scanner read files outside the checkout through symlinks.
 *
 *   npx tsx scripts/check-path-containment.ts
 */
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveInsideRoot } from '../src/lib/scanner';

async function main(): Promise<void> {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'vulnsift-check-'));
  try {
    const repo = path.join(base, 'repo');
    await fs.mkdir(path.join(repo, 'src'), { recursive: true });
    await fs.writeFile(path.join(repo, 'src', 'app.js'), 'ok\n');
    await fs.writeFile(path.join(base, 'server.env'), 'SECRET=1\n');

    await fs.symlink(path.join(base, 'server.env'), path.join(repo, 'abs-link.js'));
    await fs.symlink('../server.env', path.join(repo, 'rel-link.js'));
    await fs.symlink('src/app.js', path.join(repo, 'inside-link.js'));
    await fs.symlink(path.join(base, 'missing'), path.join(repo, 'dangling.js'));

    const real = await fs.realpath(path.join(repo, 'src', 'app.js'));

    assert.equal(await resolveInsideRoot(repo, 'src/app.js'), real, 'relative file inside');
    assert.equal(await resolveInsideRoot(repo, path.join(repo, 'src/app.js')), real, 'absolute file inside');
    assert.equal(await resolveInsideRoot(repo, 'inside-link.js'), real, 'link to a file inside');
    assert.equal(await resolveInsideRoot(repo, 'abs-link.js'), null, 'absolute link outside');
    assert.equal(await resolveInsideRoot(repo, 'rel-link.js'), null, 'relative link outside');
    assert.equal(await resolveInsideRoot(repo, '../server.env'), null, 'dot-dot path');
    assert.equal(await resolveInsideRoot(repo, path.join(base, 'server.env')), null, 'absolute path outside');
    assert.equal(await resolveInsideRoot(repo, 'dangling.js'), null, 'dangling link');
    assert.equal(await resolveInsideRoot(repo, 'src'), null, 'directory');
    assert.equal(await resolveInsideRoot(repo, '.'), null, 'the root itself');

    console.log('path containment: all checks passed');
  } finally {
    await fs.rm(base, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
