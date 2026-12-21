import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseCask, syncCaskSource } from './sync-casks.mjs';

const SYNTHETIC_CASK = `cask "example" do
  version "0.1.0"
  sha256 "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"

  url "https://github.com/TheHypertextStudio/example/releases/download/v#{version}/Example-v#{version}.dmg"
  name "Example"
end
`;

function makeRelease(repo, assetName, version, bytes, overrides = {}) {
  const digest = createHash('sha256').update(bytes).digest('hex');
  return {
    release: {
      tagName: `v${version}`,
      isDraft: false,
      isPrerelease: false,
      assets: [
        {
          name: assetName,
          digest: `sha256:${digest}`,
          url: `https://github.com/${repo}/releases/download/v${version}/${assetName}`,
        },
      ],
      ...overrides,
    },
    digest,
  };
}

test('parseCask extracts repo and template from Curfew and generic casks', async () => {
  const curfew = await readFile('Casks/curfew.rb', 'utf8');
  const parsedCurfew = parseCask(curfew);
  assert.equal(parsedCurfew.repo, 'TheHypertextStudio/curfew');
  assert.equal(parsedCurfew.assetTemplate, 'Curfew-v#{version}.dmg');

  const parsedExample = parseCask(SYNTHETIC_CASK);
  assert.deepEqual(parsedExample, {
    repo: 'TheHypertextStudio/example',
    assetTemplate: 'Example-v#{version}.dmg',
    currentVersion: '0.1.0',
    currentSha256: 'a'.repeat(64),
  });

  assert.equal(parseCask('cask "other" do\n  url "https://example.com/a.dmg"\nend\n'), null);
});

test('syncCaskSource updates version and digest idempotently for any Studio app', () => {
  const bytes = Buffer.from('signed dmg fixture');
  const { release, digest } = makeRelease('TheHypertextStudio/example', 'Example-v0.2.0.dmg', '0.2.0', bytes);

  const first = syncCaskSource(SYNTHETIC_CASK, release, bytes);
  assert.equal(first.changed, true);
  assert.equal(first.version, '0.2.0');
  assert.equal(first.digest, digest);
  assert.match(first.updatedSource, /^  version "0\.2\.0"$/m);
  assert.match(first.updatedSource, new RegExp(`^  sha256 "${digest}"$`, 'm'));

  const second = syncCaskSource(first.updatedSource, release, bytes);
  assert.equal(second.changed, false);
  assert.equal(second.updatedSource, first.updatedSource);
});

test('syncCaskSource rejects invalid releases and mismatched digests', () => {
  const bytes = Buffer.from('signed dmg fixture');
  const { release } = makeRelease('TheHypertextStudio/example', 'Example-v0.2.0.dmg', '0.2.0', bytes);

  assert.throws(() => syncCaskSource(SYNTHETIC_CASK, release, Buffer.from('tampered')), /mismatch/i);
  assert.throws(
    () => syncCaskSource(SYNTHETIC_CASK, { ...release, isDraft: true }, bytes),
    /published stable/i,
  );
  assert.throws(
    () => syncCaskSource(SYNTHETIC_CASK, { ...release, isPrerelease: true }, bytes),
    /published stable/i,
  );
  assert.throws(
    () => syncCaskSource(SYNTHETIC_CASK, { ...release, tagName: 'v0.2.0-beta.1' }, bytes),
    /SemVer/i,
  );
  assert.throws(
    () => syncCaskSource(SYNTHETIC_CASK, { ...release, assets: [] }, bytes),
    /exactly one/i,
  );
  assert.throws(
    () => syncCaskSource(SYNTHETIC_CASK, { ...release, assets: [release.assets[0], release.assets[0]] }, bytes),
    /exactly one/i,
  );
});
