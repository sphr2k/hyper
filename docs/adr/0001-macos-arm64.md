# ADR 0001 — Maintain classic Hyper for Apple Silicon

Accepted on 2026-12-31 · [Implementation specification](../specs/macos-arm64.md)

## Context

The goal is a small, familiar terminal with tabs, split panes and configurable keyboard shortcuts. The starting point is [Quine canary at 4aeba7f](https://github.com/quine-global/hyper/tree/4aeba7fdc8d17b27b35a6774f61265912c685585). At this revision Electron 38.6.0 is out of support. The inherited macOS build uses ad-hoc signing and Sparkle. These are baseline observations. The work below is pending.

## Decision

Maintain an independent macOS arm64 release line on `canary`. Keep the React interface, xterm.js, node-pty, Hyper JSON and the legacy migration path. Upgrade Electron to a supported stable major starting at 45 or later. Validate the packaged terminal after dependency changes.

Use GitHub Actions for builds, GitHub Releases for immutable versioned artifacts, Homebrew for upgrades and Renovate for maintenance. Remove the app updater and automatic plugin downloads. Local plugins remain an explicit user choice. Preserve upstream attribution and review selected upstream fixes before importing them.

## Alternatives considered

- Vercel canary uses Electron 22 and older build dependencies. Starting there would repeat migration work already present in Quine.
- Hyperia adds a Rust sidecar and agent integration throughout session startup. Removing those features would widen the maintenance surface.
- Shipping Quine unchanged leaves release control and update feeds with upstream.

## Consequences

The fork owns runtime support, native module rebuilds, signing and delivery. Intel, Linux and Windows receive no release guarantees. Keep shared code where removing it would complicate upstream merges. Users run Homebrew upgrades themselves. A notarized release depends on Apple Developer ID credentials. Ad-hoc previews carry no such assurance.

Revisit this decision if a maintained upstream provides the same terminal behavior and distribution guarantees, or if another architecture becomes a supported target.
