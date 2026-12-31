# Hyper for macOS arm64

Target behavior · [ADR 0001](../adr/0001-macos-arm64.md) · [Issue tracker](https://github.com/sphr2k/hyper/issues)

## Delivery order

Establish R1 first. R2 through R5 can then proceed independently. Validate their combined result before R6. R7 consumes R6 artifacts. Start R8 once R1 is green.

## R1

[Build and smoke-test macOS arm64 on GitHub Actions](https://github.com/sphr2k/hyper/issues/1)

- Run lint, type checks, tests and packaging on PRs and canary with pinned Actions, Node and pnpm. Use frozen installs for both manifests.
- Inspect app and native PTY architecture on Apple Silicon. Launch the packaged app, echo a marker through a real PTY, resize and exit. Fail on timeout.
- Remove Forgejo and non-macOS release jobs from the maintained path. Document local reproduction and retain upstream license notices.

Upload logs and the app as temporary CI artifacts. PR jobs run read-only without release credentials. Assert arm64 using the runner and packaged Mach-O binaries.

## R2

[Upgrade Electron and rebuild native modules](https://github.com/sphr2k/hyper/issues/2)

- Align snapshots, rebuild tools and node-pty with the chosen runtime. Commit both lockfile changes where applicable.
- Run the packaged smoke test and verify launch, reload, window close and PTY cleanup. Record Electron, Chromium and Node versions.
- Verify HTTP(S) links open externally and terminal content cannot navigate the app window.

Check the [Electron support schedule](https://releases.electronjs.org/schedule) at merge and release time. An unsupported runtime blocks publication.

## R3

[Upgrade xterm.js and preserve classic Hyper interactions](https://github.com/sphr2k/hyper/issues/3)

- Upgrade @xterm/xterm and compatible add-ons together. Keep the existing tab bar, shortcuts and split layout.
- Exercise both split directions, focus, resize, scrollback, copy on selection, paste and zoom reset. Check configurable Option+D and Option+Shift+D.
- Test Nerd Font glyphs, combining characters, wide characters and cursor alignment across splits. Record any manual checks.

Use a sample profile with CaskaydiaCove Nerd Font Mono at 18 px. Verify the configured mappings survive restart and each split has an independent PTY. Compare the single-pane window with the baseline for added UI.

## R4

[Preserve configuration and stop automatic plugin installation](https://github.com/sphr2k/hyper/issues/4)

- Preserve existing JSON and XDG paths. Import legacy settings once, including when .hyper_plugins/local is missing. Keep originals intact.
- Test font settings, keymaps, CSS, invalid input and a second launch. Document the legacy macOS Application Support location.
- Disable automatic install and update even for inherited configs. Preserve explicit local plugin loading. Test a missing remote plugin offline.

Default to ~/.config/Hyper/hyper.json or $XDG_CONFIG_HOME/Hyper/hyper.json. Existing JSON wins. Test ~/.hyper.js with no XDG override. Document how to copy a trusted legacy file from ~/Library/Application Support/Hyper/.hyper.js before first launch. Report migration failures and preserve recoverable input.

## R5

[Remove Sparkle and upstream update services](https://github.com/sphr2k/hyper/issues/5)

- Remove Sparkle packaging, appcasts, scheduled checks and upstream update menu actions. Retire obsolete release instructions.
- Assign a fork-specific bundle ID and document app and CLI conflicts. Keep configuration paths compatible.
- Verify clean launch and relaunch offline. Inspect packaged metadata and confirm no requests to upstream update servers.

Run the offline test with a clean shell and no user plugins. Check startup, idle and shutdown. Ignore legacy updateChannel values without rewriting the profile.

## R6

[Publish versioned arm64 artifacts on GitHub Releases](https://github.com/sphr2k/hyper/issues/6)

- Build from a version tag in sphr2k/hyper only. Match tag to app version. Publish a DMG and SHA-256 after packaged tests pass.
- Use Developer ID, notarization and stapling when configured. Validate the final app and DMG. Fail a requested notarized build if signing or verification fails.
- Allow explicitly selected ad-hoc previews only as clearly marked prereleases. Dry-run without publishing and document release permissions and recovery.

Create one release asset per version. Compute the checksum after all signing and stapling. Test codesign verification, Gatekeeper assessment and stapler validation on the distributed files. Only the publish job receives write permission. Never replace an existing asset silently.

## R7

[Distribute Hyper through a Homebrew cask](https://github.com/sphr2k/hyper/issues/7)

- Use a distinct cask token, arm64 restriction, exact release URL and verified SHA-256. Document the tap location and any Hyper.app or hyper CLI conflict.
- Install on a clean Mac, launch, upgrade between two releases and uninstall without deleting user configuration.
- Document rollback to a previous checksum-pinned version. Exclude preview builds from routine upgrades.

Exercise brew install, upgrade and uninstall against the published bytes. Reject a checksum mismatch. Keep the previous cask revision available for rollback.

## R8

[Configure Renovate for the fork](https://github.com/sphr2k/hyper/issues/8)

- Cover root and app manifests, pnpm lockfiles and GitHub Actions. Group xterm add-ons with the renderer and keep Electron major upgrades separate.
- Validate config and confirm fork discovery with a dry run. Document any onboarding needed for the chosen runner.
- Require packaged tests before merging runtime updates and document how to check Electron support dates.

Run a scheduled dependency check and verify a sample update reaches PR validation. A staged config alone does not demonstrate that Renovate runs on a fork.

## Release evidence

Attach the source SHA, OS and architecture, dependency versions, CI run, signing status, artifact checksum and manual test results to the release record. A failed gate leaves the last working release and cask unchanged. Document any missing verification explicitly.
