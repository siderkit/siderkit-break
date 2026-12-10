# Packaging drafts

These are unsubmitted drafts for the free distribution channels. Nothing here
runs in CI yet. See [docs/distribution.md](../docs/distribution.md) for the
plan and [docs/release.md](../docs/release.md) for the GitHub release flow.

| Channel       | Draft                        | Submit to                                                                       | Notes                                                             |
| ------------- | ---------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| winget        | `winget/`                    | PR to `microsoft/winget-pkgs` under `manifests/s/Siderkit/SiderkitBreak/1.0.5/` | `wingetcreate submit` or `komac` can open the PR from these files |
| Homebrew Cask | `homebrew/siderkit-break.rb` | PR to `homebrew/homebrew-cask` as `Casks/s/siderkit-break.rb`                   | Homebrew may require notarization before accepting the cask       |
| Flathub       | `flatpak/`                   | PR to `flathub/flathub` against `new-pr`                                        | Needs screenshots and the updater disabled inside the sandbox     |
| Snap Store    | `snap/snapcraft.yaml`        | `snapcraft.io` account, then `snapcraft upload`                                 | Needs a registered name and an autostart interface decision       |

The hashes in the manifests are the published v1.0.5 assets:

| Asset                                  | SHA-256                                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| `Siderkit-Break_windows_x64-setup.exe` | `064f81a0a5edd0793586ad75993339494557cdd5f5061d2124850e1445acd02e` |
| `Siderkit-Break_macos_universal.dmg`   | `e975ffe935a4e9fc1a498c7f2f0a2562c34fdeb7a03acccd1c437cd74ddd3128` |
| `Siderkit-Break_linux_amd64.deb`       | `bc543b5206ea5b796e63a640e9ac4d906412ebabd666fe79eab6173dbeac5c2a` |

## Before any store build

- Disable the in-app updater in store-managed builds (Flatpak, Snap, MSIX).
- Decide the data-directory story: Flatpak moves data to
  `~/.var/app/com.siderkit.break/`, and an MSIX package virtualizes AppData.
- Add AppStream screenshots and release notes for Flathub.

## SignPath and Tauri

SignPath signs an uploaded artifact and returns it, so the Windows flow needs an
order that keeps the updater working:

1. Build the NSIS installer.
2. Submit the installer (and, ideally, the inner `siderkit-break.exe`) to
   SignPath and download the signed files.
3. The Tauri updater `.sig` covers the installer bytes, so signing after the
   build invalidates it. Re-sign the Authenticode-signed installer with
   `pnpm tauri signer sign <installer>` (the key is the existing
   `TAURI_SIGNING_PRIVATE_KEY` secret) and rebuild `latest.json`.
4. Upload the signed installer plus the regenerated signature.

The alternative is a Tauri `bundle.windows.signCommand` that calls a signing
service synchronously, but SignPath's approval step is manual per release, so
the post-build flow fits it better.
