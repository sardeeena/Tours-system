import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { resolveReleaseCommit, writeReleaseMarker } from './write_release_marker.mjs';

const SHA = '0123456789abcdef0123456789abcdef01234567';

test('uses the GitHub commit SHA when available', () => {
  assert.equal(resolveReleaseCommit({ GITHUB_SHA: SHA }), SHA);
});

test('falls back to the checked-out Git commit when CI environment variables are absent', () => {
  const runGit = (_command, args) => {
    assert.deepEqual(args, ['rev-parse', 'HEAD']);
    return SHA + '\n';
  };
  assert.equal(resolveReleaseCommit({}, runGit), SHA);
});

test('returns unknown instead of reusing a stale marker when no commit can be resolved', () => {
  assert.equal(resolveReleaseCommit({}, () => { throw new Error('no git checkout'); }), 'unknown');
});

test('stamps both Hostinger publishing paths and embeds the complete policy in the server module', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'release-marker-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const robotsPath = path.join(dir, 'dist', 'robots.txt');
  const sourceRobotsPath = path.join(dir, 'public', 'robots.txt');
  const releaseModulePath = path.join(dir, 'src', 'hostingerRelease.ts');
  const policy = '# Hostinger-Release-Marker: BUILD_COMMIT\nUser-agent: *\nAllow: /\n';
  await Promise.all([
    mkdir(path.dirname(robotsPath), { recursive: true }),
    mkdir(path.dirname(sourceRobotsPath), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(robotsPath, policy, 'utf8'),
    writeFile(sourceRobotsPath, policy, 'utf8'),
  ]);

  const commit = await writeReleaseMarker({
    robotsPath,
    sourceRobotsPath,
    releaseModulePath,
    env: { GITHUB_SHA: SHA },
  });
  const [builtResult, sourceResult, moduleContent] = await Promise.all([
    readFile(robotsPath, 'utf8'),
    readFile(sourceRobotsPath, 'utf8'),
    readFile(releaseModulePath, 'utf8'),
  ]);

  assert.equal(commit, SHA);
  for (const result of [builtResult, sourceResult]) {
    assert.match(result, new RegExp('^# Hostinger-Release-Marker: ' + SHA + '$', 'm'));
    assert.match(result, /User-agent: \*/);
    assert.match(result, /Allow: \//);
    assert.doesNotMatch(result, /BUILD_COMMIT/);
  }
  assert.match(moduleContent, new RegExp('HOSTINGER_RELEASE_COMMIT = "' + SHA + '"'));
  assert.match(moduleContent, /HOSTINGER_ROBOTS_CONTENT = /);
  assert.ok(moduleContent.includes(JSON.stringify(builtResult)), 'Generated server module embeds the complete built robots policy');
});

test('fails closed if either publishing copy has no release-marker placeholder', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'release-marker-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const robotsPath = path.join(dir, 'dist', 'robots.txt');
  const sourceRobotsPath = path.join(dir, 'public', 'robots.txt');
  const releaseModulePath = path.join(dir, 'src', 'hostingerRelease.ts');
  await Promise.all([
    mkdir(path.dirname(robotsPath), { recursive: true }),
    mkdir(path.dirname(sourceRobotsPath), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(robotsPath, '# Hostinger-Release-Marker: BUILD_COMMIT\nUser-agent: *\nAllow: /\n', 'utf8'),
    writeFile(sourceRobotsPath, 'User-agent: *\nAllow: /\n', 'utf8'),
  ]);
  await assert.rejects(
    () => writeReleaseMarker({ robotsPath, sourceRobotsPath, releaseModulePath, env: { GITHUB_SHA: SHA } }),
    /source and built robots.txt must both contain the Hostinger release-marker placeholder/,
  );
});
