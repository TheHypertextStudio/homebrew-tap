# Hypertext Studio Homebrew tap

Install [Curfew](https://thecurfew.app) for Mac with Homebrew:

```sh
brew install --cask thehypertextstudio/tap/curfew
```

Curfew needs macOS 26 or later. This also installs two commands: `curfew-ctl`, which controls Curfew from a terminal, and `curfew-mcp`, which connects AI assistants to it. The [command line guide](https://thecurfew.app/docs/cli) has examples.

## Upgrade

```sh
brew upgrade --cask thehypertextstudio/tap/curfew
```

## Uninstall

```sh
brew uninstall --cask curfew
```

This keeps your Curfew data. To delete the data too, add `--zap`.

Homebrew asks Curfew to remove its background service first. If that fails, Homebrew stops and leaves Curfew installed.

## Problems

Report problems with Curfew in [its repository](https://github.com/TheHypertextStudio/curfew/issues), and problems with installing it [here](https://github.com/TheHypertextStudio/homebrew-tap/issues).

[Maintenance](docs/maintenance.md) explains how new versions reach this tap.

## License

[MIT](LICENSE) for the files in this repository. Curfew has [its own license](https://github.com/TheHypertextStudio/curfew/blob/main/LICENSE).
