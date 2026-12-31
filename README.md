<p align="center">
<a href="https://hyper.quineglobal.com/"><img alt="hyper - modern web-based terminal" height=150 src="https://github.com/user-attachments/assets/3096f20a-8116-45ce-8c5e-0f1106107484"></a>
</p>

<p>
  <a aria-label="Vercel logo" href="https://vercel.com"><img 
    src="https://img.shields.io/badge/MADE%20BY%20Vercel-000000.svg?style=for-the-badge&logo=vercel&labelColor=000000&logoWidth=20"
  /></a> <a aria-label="Quine logo" href="https://quineglobal.com"><img
     width="143" height="28" alt="forked-by-quine" src="https://github.com/user-attachments/assets/57decaa2-7d8c-4d13-ada7-ff6b964346f7"
  /></a>
</p>

Classic Hyper for macOS on Apple Silicon, a terminal built on web technologies. This is an independent fork of [Quine's Hyper](https://github.com/quine-global/hyper), itself a fork of [Vercel's Hyper](https://github.com/vercel/hyper). Every merge that changes the app publishes a [release](https://github.com/sphr2k/hyper/releases) for arm64, signed ad hoc.

[Decision](https://github.com/sphr2k/architecture/blob/main/docs/adr/026-hyper-macos-arm64.md) · [Specification](https://github.com/sphr2k/architecture/blob/main/docs/specs/hyper.md) · [Agent instructions](AGENTS.md)

## Build

With [mise](https://mise.jdx.dev), on macOS or x86_64 Linux:

```sh
mise install
mise run package   # dist/Hyper-0.0.0-mac-arm64.zip, signed ad hoc
mise run check     # lint, tests and package, as in CI. On a Mac also the smoke test
```

Bun bundles the app. On Linux, clang and lld compile two small native modules against a macOS SDK that the build downloads. CI builds there too.

## Development

```sh
bun run app     # build and start without packaging
bun run smoke   # drive the packaged app in the background, on a Mac
```
