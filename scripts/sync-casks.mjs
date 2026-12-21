import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const VERSION_LINE = /^  version "([^"]+)"$/gm;
const SHA_LINE = /^  sha256 "([a-f0-9]{64})"$/gm;
const URL_LINE =
  /^  url "https:\/\/github\.com\/(TheHypertextStudio\/[A-Za-z0-9._-]+)\/releases\/download\/v#\{version\}\/([^"]+)"$/m;
const SEMVER_TAG = /^v((?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*))$/;

export function parseCask(source) {
  const versions = [...source.matchAll(VERSION_LINE)];
  const shas = [...source.matchAll(SHA_LINE)];
  const urlMatch = URL_LINE.exec(source);
  if (!urlMatch || versions.length !== 1 || shas.length !== 1) {
    return null;
  }
  return {
    repo: urlMatch[1],
    assetTemplate: urlMatch[2],
    currentVersion: versions[0][1],
    currentSha256: shas[0][1],
  };
}

export function syncCaskSource(source, release, assetBytes) {
  const parsed = parseCask(source);
  if (!parsed) {
    throw new Error('Cask must pin one version, one sha256, and a TheHypertextStudio GitHub Release URL.');
  }
  if (!release || release.isDraft !== false || release.isPrerelease !== false) {
    throw new Error('Select a published stable GitHub Release.');
  }
  const version = SEMVER_TAG.exec(release.tagName ?? '')?.[1];
  if (!version) {
    throw new Error(`Release tag must be strict SemVer (vMAJOR.MINOR.PATCH), got ${release.tagName}.`);
  }
  const assetName = parsed.assetTemplate.replaceAll('#{version}', version);
  const expectedUrl = `https://github.com/${parsed.repo}/releases/download/v${version}/${assetName}`;
  const matches = (release.assets ?? []).filter((asset) => asset.name === assetName);
  if (matches.length !== 1) {
    throw new Error(`Release ${release.tagName} must contain exactly one ${assetName} asset.`);
  }
  const asset = matches[0];
  if (asset.url !== expectedUrl || !/^sha256:[a-f0-9]{64}$/.test(asset.digest ?? '')) {
    throw new Error(`Asset ${assetName} must match ${expectedUrl} with a SHA-256 digest.`);
  }
  const digest = createHash('sha256').update(assetBytes).digest('hex');
  if (asset.digest !== `sha256:${digest}`) {
    throw new Error(`SHA-256 mismatch for ${assetName}: downloaded bytes do not match release digest.`);
  }
  const updatedSource = source
    .replace(/^  version "[^"]+"$/m, `  version "${version}"`)
    .replace(/^  sha256 "[^"]+"$/m, `  sha256 "${digest}"`);
  return {
    updatedSource,
    version,
    digest,
    changed: updatedSource !== source,
  };
}

function readLatestRelease(repo) {
  try {
    const raw = execFileSync(
      'gh',
      ['release', 'view', '--repo', repo, '--json', 'tagName,isDraft,isPrerelease,assets'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function syncAllCasks({ apply = false, casksDir = new URL('../Casks/', import.meta.url) } = {}) {
  const entries = (await readdir(casksDir)).filter((name) => name.endsWith('.rb')).sort();
  const results = [];
  for (const name of entries) {
    const fileUrl = new URL(name, casksDir);
    const source = await readFile(fileUrl, 'utf8');
    const parsed = parseCask(source);
    if (!parsed) {
      console.log(`skipped Casks/${name}: does not match a TheHypertextStudio release URL`);
      results.push({ name, status: 'skipped' });
      continue;
    }
    const release = readLatestRelease(parsed.repo);
    if (!release) {
      console.log(`skipped Casks/${name}: no published latest release for ${parsed.repo}`);
      results.push({ name, status: 'skipped' });
      continue;
    }
    const version = SEMVER_TAG.exec(release.tagName ?? '')?.[1];
    if (!version || release.isDraft !== false || release.isPrerelease !== false) {
      console.log(`skipped Casks/${name}: latest release is not a published SemVer release`);
      results.push({ name, status: 'skipped' });
      continue;
    }
    const assetName = parsed.assetTemplate.replaceAll('#{version}', version);
    const matching = (release.assets ?? []).filter((asset) => asset.name === assetName);
    if (
      matching.length === 1 &&
      version === parsed.currentVersion &&
      matching[0].digest === `sha256:${parsed.currentSha256}`
    ) {
      console.log(`unchanged Casks/${name}: already at ${version}`);
      results.push({ name, status: 'unchanged', version });
      continue;
    }
    const temporary = await mkdtemp(join(tmpdir(), 'homebrew-tap-sync-'));
    try {
      execFileSync(
        'gh',
        ['release', 'download', release.tagName, '--repo', parsed.repo, '--pattern', assetName, '--dir', temporary],
        { stdio: ['ignore', 'ignore', 'inherit'] },
      );
      const bytes = await readFile(join(temporary, assetName));
      const synced = syncCaskSource(source, release, bytes);
      if (synced.changed && apply) {
        await writeFile(fileUrl, synced.updatedSource);
      }
      const status = synced.changed ? 'updated' : 'unchanged';
      console.log(`${status} Casks/${name}: ${parsed.currentVersion} -> ${synced.version}`);
      results.push({ name, status, version: synced.version });
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--apply')) {
    console.error('Usage: node scripts/sync-casks.mjs [--apply]');
    process.exit(1);
  }
  syncAllCasks({ apply: args.includes('--apply') }).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
