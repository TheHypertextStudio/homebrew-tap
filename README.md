# Hypertext Studio Homebrew tap

Install [Curfew](https://thecurfew.app) for Mac with Homebrew.

## Status

The tap has one app, Curfew, which needs macOS 26 or later. New versions arrive here after each Curfew release.

## Install

```sh
brew install --cask thehypertextstudio/tap/curfew
```

This also installs two commands: `curfew-ctl`, which controls Curfew from a terminal, and `curfew-mcp`, which connects AI assistants to it. The [command line guide](https://thecurfew.app/docs/cli) has examples.

### Upgrade

```sh
brew upgrade --cask thehypertextstudio/tap/curfew
```

### Uninstall

```sh
brew uninstall --cask curfew
```

This keeps your Curfew data. To delete the data too, add `--zap`.

Homebrew asks Curfew to remove its background service first. If that fails, Homebrew stops and leaves Curfew installed.

## Build

There is nothing to compile. To check a change, you need macOS, [Homebrew](https://brew.sh) and Node.js 24 or later:

```sh
git clone https://github.com/TheHypertextStudio/homebrew-tap
cd homebrew-tap
node --test scripts/*.test.mjs
brew style Casks/curfew.rb
```

[Development](docs/DEVELOPMENT.md) explains each check.

## Code

| Folder    | Contents                               |
| --------- | -------------------------------------- |
| `Casks`   | The Homebrew file that installs Curfew |
| `scripts` | Updates and checks that file           |
| `Tests`   | Tests that load it with Homebrew       |

## Documentation

- [Development](docs/DEVELOPMENT.md)
- [Maintenance](docs/maintenance.md): how new versions reach this tap

## Contributing

Report problems with Curfew in [its repository](https://github.com/TheHypertextStudio/curfew/issues), and problems with installing it [here](https://github.com/TheHypertextStudio/homebrew-tap/issues). Pull requests are welcome. Start with the [contributing guide](https://github.com/TheHypertextStudio/.github/blob/main/CONTRIBUTING.md).

Report security problems [privately on GitHub](https://github.com/TheHypertextStudio/homebrew-tap/security/advisories/new).

## License

[MIT](LICENSE) for the files in this repository. Curfew has [its own license](https://github.com/TheHypertextStudio/curfew/blob/main/LICENSE).
