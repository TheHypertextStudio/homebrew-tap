# Maintaining released casks

Studio maintainers publish only approved, stable public app releases here. End users use Homebrew and do not run these maintenance commands.

The Curfew cask, release updater, unit tests, and native artifact tests come from the Curfew repository. The import hashes in `docs/upstream.json` identify the exact source bytes. Do not change a version or checksum by hand.

## Automated updates (default)

This repository keeps every `Casks/*.rb` pointing at a `TheHypertextStudio/*` GitHub Release up to date automatically through `.github/workflows/sync-casks.yml`. Every 15 minutes (or on manual dispatch), the workflow checks each app's latest published stable release using GitHub Actions' built-in `GITHUB_TOKEN`, downloads the canonical DMG to verify its SHA-256, runs `node --test scripts/*.test.mjs`, `brew style Casks/*.rb`, and `node scripts/validate-release.mjs` on a clean macOS runner, and pushes the verified commit to `main` (main enforces linear history, no force-pushes, and no deletion, and verify.yml checks every pull request and push).

Zero personal access tokens, organization secrets, or custom GitHub Apps are required. Adding a new app needs only committing its `Casks/<product>.rb` with a `https://github.com/TheHypertextStudio/<repo>/releases/download/v#{version}/...` URL.

## Manual fallback

Use the commands below only when recovering manually or testing a release locally. The proposal command preserves an existing update branch, refuses conflicting release contents, and reuses an open pull request.

```sh
node scripts/update-homebrew-cask.mjs --latest --apply
node scripts/propose-update.mjs
```

Run these commands in a checkout of this tap with your verified Studio Git identity. The proposal command preserves an existing update branch, refuses conflicting release contents, and reuses an open pull request. It prints the review URL. CI validates the actual pull request head before rebase integration.

The normal pull request checks validate the downloaded release, signature, notarization, and both Homebrew-managed commands in disposable directories. They never launch Curfew or operate on the installed app. Review and rebase-merge the resulting pull request. The app release process remains in Curfew.

To inspect locally, run `node scripts/update-homebrew-cask.mjs --latest`. Add `--apply` to prepare a change. Keep the existing command artifacts and successful unregister requirement. Revert the cask commit through a reviewed pull request if packaging regresses; do not rewrite an app release.

For local artifact acceptance, run `node scripts/validate-release.mjs`. An existing verified read-only DMG mount can be reused with explicit DMG and mount paths; the command verifies their native image association before reading the mounted app. It copies the app before Homebrew tests and detaches only mounts it created.

Run **Homebrew acceptance** on tap `main` after integration to test the public install on a clean GitHub-hosted Mac. The job starts outside the checkout, installs the public cask by its fully qualified name, and runs both commands through PATH. It repeats the install and verifies that Homebrew preserves the command links.

## Test a signed candidate before publication

Use the [Curfew candidate acceptance runbook](https://github.com/TheHypertextStudio/curfew/blob/286ad403b9cd507566b4f6fa1d6d70f46cdfc959/Documentation/homebrew-candidate-acceptance.md) to run a fresh install and an upgrade from the published cask on separate clean Macs. Pass the signing run ID, source commit, and DMG checksum from the candidate manifest. The job verifies both commands on PATH and repeats the Homebrew operation to check that it leaves the installation unchanged.

For example, [the 0.0.20 candidate check](https://github.com/TheHypertextStudio/curfew/actions/runs/42203730847) upgraded public 0.0.16 and tested all 22 beta help paths.
