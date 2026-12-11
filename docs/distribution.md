# Distribution, signing, and stores

> Status: working plan, 2026-12-10. Owner decision: free channels first
> ("这一期全部按免费的弄"); paid/account-gated channels come in a later round.

## 1. Where the build ships today

- GitHub Releases is the only binary store; `dl.siderkit.com` proxies it.
- Windows: NSIS per-user installer. macOS: universal DMG. Linux: deb, rpm, AppImage.
- The Windows updater is minisign-signed (separate from OS code signing).
- No Authenticode certificate and no Apple signing/notarization yet, so
  SmartScreen and Gatekeeper warn on direct downloads.
- Since 2026-12-10 only `v1.0.4` exists on GitHub and the other remotes; every
  earlier release and tag was withdrawn. See [release.md](release.md).

## 2. Two separate problems

| Problem                             | What fixes it                                                          |
| ----------------------------------- | ---------------------------------------------------------------------- |
| The OS does not trust the installer | Code signing (Authenticode), Apple notarization, or store distribution |
| Nobody finds the app                | Package managers and stores (winget, Flathub, Snap, Homebrew, ...)     |

Signing does not create discovery, and a store listing does not fix the warning
on the direct download. Both matter.

## 3. Phase 1: free channels (this round)

| Channel             | Package                             | Cost         | Needs                                                             | Notes                                                                                                      |
| ------------------- | ----------------------------------- | ------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| SignPath Foundation | Authenticode for the NSIS installer | Free for OSS | Application, CI signing step, per-release approval                | Certificate is issued to SignPath Foundation, so the publisher name is "SignPath Foundation", not Siderkit |
| winget              | Existing NSIS installer             | Free         | Manifest PR to `microsoft/winget-pkgs`                            | No signing required; best Windows reach for the effort                                                     |
| Homebrew Cask       | Existing DMG                        | Free         | Cask PR to `homebrew/homebrew-cask`                               | Works without notarization because brew downloads without quarantine; notarization later makes it clean    |
| AppImageHub         | Existing AppImage                   | Free         | Metadata PR to `appimage.github.io`                               | Almost free, the AppImage already exists                                                                   |
| AUR                 | AppImage or source build            | Free         | `PKGBUILD`                                                        | Arch users only                                                                                            |
| Flathub             | Flatpak                             | Free         | Flatpak manifest, AppStream metainfo, sandbox permissions, review | Reaches GNOME Software and KDE Discover; needs the most work                                               |
| Snap Store          | Snap                                | Free         | `snapcraft.yaml`, Ubuntu One account, review                      | The "Ubuntu Store" entry point; store-managed updates                                                      |

Deferred because they are not free: Apple Developer Program ($99/year,
needed for notarization), OV certificate (~$150-300/year), Microsoft Store
developer account, Setapp.

Phase 1 therefore leaves macOS users with the Gatekeeper warning on direct
downloads. That is the known trade-off of a free-only round.

## 4. Phase 2: paid or account-gated

| Channel                        | Cost                       | Why later                                                          |
| ------------------------------ | -------------------------- | ------------------------------------------------------------------ |
| Apple Developer + notarization | $99/year                   | Removes the macOS warning; also required for a clean Homebrew Cask |
| OV certificate (or EV)         | ~$150-300/year + cloud HSM | Shows Siderkit as the publisher instead of SignPath Foundation     |
| Microsoft Store                | Developer account fee      | Discovery plus a Store-managed install path                        |
| Setapp                         | Application only           | Curated paid macOS market                                          |

Azure Artifact Signing (formerly Trusted Signing) does not fit unless there is
an entity in one of its supported regions: individual developers are limited to
the US and Canada, and organizations to a 12-country list that does not include
China.

## 5. Channel matrix

| OS      | Channel                                         | Format           | Effort                      | Cost        | Verdict                                                                                     |
| ------- | ----------------------------------------------- | ---------------- | --------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| Windows | winget                                          | NSIS             | Low                         | Free        | Do first                                                                                    |
| Windows | Microsoft Store (EXE/MSI path)                  | NSIS             | Medium                      | Account fee | Needs Authenticode, offline installer, silent `/S`, versioned HTTPS URL                     |
| Windows | Microsoft Store (MSIX)                          | MSIX             | Medium-high                 | Account fee | Microsoft re-signs for free, but Tauri has no native MSIX target and AppData is virtualized |
| Windows | Chocolatey / Scoop                              | nupkg / manifest | Low                         | Free        | Optional                                                                                    |
| macOS   | DMG + notarization                              | DMG              | Low once the account exists | $99/year    | Phase 2                                                                                     |
| macOS   | Homebrew Cask                                   | Cask             | Low                         | Free        | Phase 1                                                                                     |
| macOS   | Mac App Store                                   | pkg              | High                        | $99/year    | Blocked: transparency uses a private API                                                    |
| macOS   | Setapp                                          | Custom           | Medium                      | Application | Optional                                                                                    |
| Linux   | Flathub                                         | Flatpak          | Medium-high                 | Free        | Phase 1                                                                                     |
| Linux   | Snap Store                                      | Snap             | Medium                      | Free        | Phase 1                                                                                     |
| Linux   | AppImageHub                                     | AppImage         | Low                         | Free        | Phase 1                                                                                     |
| Linux   | AUR                                             | PKGBUILD         | Low                         | Free        | Phase 1                                                                                     |
| Linux   | COPR / OBS / PPA                                | rpm / deb repo   | Medium                      | Free        | Optional                                                                                    |
| China   | 360, Tencent, Huawei, Lenovo, UOS, Kylin stores | Varies           | Medium-high                 | Varies      | Only if China is a target market                                                            |

## 6. Engineering constraints before any store build

1. **Updater conflict.** Store-managed builds (Flatpak, Snap, MSIX) must not
   run the Tauri updater. Detect the package at runtime (`/.flatpak-info`, the
   `SNAP` environment variable, MSIX package identity) and hide the update UI.
2. **Data directories.** Flatpak moves data to `~/.var/app/<id>/`, MSIX
   virtualizes AppData. An existing NSIS user would lose settings and history
   unless a migration is written.
3. **Sandbox permissions.** Tray (StatusNotifierWatcher), autostart (background
   portal), global shortcuts, and single-instance DBus all need explicit
   configuration in Flatpak and Snap.
4. **AppStream metainfo.** Flathub and the GNOME/KDE software centers require
   `metainfo.xml` with screenshots, release notes, and a content rating.
5. **Privacy disclosure.** The optional anonymous install counter must be
   described in the store listing and stay off-by-default if a store requires
   it.
6. **Windows Store EXE path.** The submitted installer must be signed, hosted at
   a versioned HTTPS URL, install silently, and be standalone/offline. The
   current NSIS embeds the WebView2 bootstrapper (a downloader), so a Store
   submission needs `webviewInstallMode: offlineInstaller` or a documented
   exception.

## 7. Next actions

Submission status (2026-12-11):

- winget: PR microsoft/winget-pkgs#503111 is open; it waits for the maintainer
  to post the CLA agreement.
- AppImageHub: PR AppImage/appimage.github.io#13396 passed the catalog test
  (`screenshot-ok`) and waits for a maintainer merge.
- Homebrew Cask: PR Homebrew/homebrew-cask#310082 was closed by the template
  bot; defer until it can be audited on macOS and the DMG is notarized.

- [x] Apply to SignPath Foundation with the repository URL and a `CODE_SIGNING.md`
      (submitted 2026-12-10; waiting for review, no SLA).
- [x] Prepare the winget manifest (`packaging/winget/`).
- [x] Prepare the Homebrew Cask file (`packaging/homebrew/`).
- [x] Add AppStream metainfo and prepare the Flatpak manifest (`packaging/flatpak/`).
- [x] Draft the snapcraft.yaml (`packaging/snap/`).
- [x] Submit the prepared manifests to their stores once the release assets are final.
- [x] Add an AppImageHub entry (PR AppImage/appimage.github.io#13396; the catalog test
      passed with `screenshot-ok`).
- [x] Embed AppImage update information and publish the `.zsync` companion, and drop
      `linux` from the AppImage asset name (verified in the Ubuntu VM on 2026-12-11).
- [ ] Revisit Apple notarization and the Microsoft Store in the paid round.

## 8. Decisions recorded

- 2026-12-10: reminder cards never steal keyboard focus (see
  [ADR-0005](adr/0005-passive-reminder-cards.md)).
- 2026-12-10: pre-GPL releases and tags withdrawn; `1.0.4` and later stay online.
- 2026-12-10: free distribution channels first; paid signing and stores later.
- 2026-12-10: SignPath Foundation application submitted for code signing.

## 9. SignPath application record

| Field              | Value                                                                       |
| ------------------ | --------------------------------------------------------------------------- |
| Submitted          | 2026-12-10                                                                  |
| Status             | Acknowledged by SignPath on 2026-12-10; waiting for review                  |
| Account holder     | Siderkit Happy                                                              |
| Contact email      | siderkit@163.com                                                            |
| Project Name       | Siderkit Break                                                              |
| Repository URL     | https://github.com/siderkit/siderkit-break                                  |
| Homepage URL       | https://siderkit.com/                                                       |
| Privacy Policy URL | https://github.com/siderkit/siderkit-break/blob/master/PRIVACY.md           |
| Category           | Productivity                                                                |
| Build System       | GitHub Actions                                                              |
| Tagline            | A calm, local-first focus timer that reminds you to stand up and look away. |

Download URL was left for after the code signing policy is pushed; the
candidate is `https://github.com/siderkit/siderkit-break`. When the Foundation
replies, record the account, organization, and signing IDs here, then wire
`release.yml` (see the signing-order note in [packaging/README.md](../packaging/README.md)).
