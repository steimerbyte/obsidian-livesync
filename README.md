# Self-hosted LiveSync Efficient

**Self-hosted LiveSync Efficient** is the fork of [Self-hosted LiveSync](https://github.com/vrtmrz/obsidian-livesync) maintained by [steimerbyte](https://github.com/steimerbyte). It keeps the upstream synchronisation protocol, the remote database format, and the settings schema, and adds client-side work for devices with a smaller memory budget: a load-aware RAM/CPU optimiser, bounded and guarded file reads, a redesigned status card, compact notification surfaces, and the memory, CPU, and bundle improvements listed under [Performance and resource usage](#performance-and-resource-usage).

- **Plug-in ID:** `livesync-efficient`, deliberately distinct from upstream, so a Community Plugins update of `obsidian-livesync` cannot overwrite this fork.
- **Install:** use BRAT with `steimerbyte/obsidian-livesync`, or copy the release assets into `.obsidian/plugins/livesync-efficient/`.
- **Before installing or upgrading:** back up your Vault.

> [!IMPORTANT]
> This plug-in is not compatible with the official 'Obsidian Sync' and cannot synchronise with it. Do not enable it alongside another synchronisation solution, including iCloud or Obsidian Sync. For backups, see [Differential ZIP Backup](https://github.com/vrtmrz/diffzip).

## What this fork adds

- **Status card.** A compact orb expands into a single card which reports the state, start-up progress with tick marks, warnings, backlog, six phases with their own status, and recent activity. Manual-sync, governor, and debug notices appear in this card instead of separate notice cards or toasts.
- **RAM/CPU optimiser.** A resource governor admits work by priority and pauses background work when the device is under pressure. It is enabled by default and can be toggled per device.
- **Read size guard.** Every whole-file read the plug-in performs is checked against the file size first. Files above 16 MiB on mobile or 64 MiB on desktop are refused and logged once, rather than read into memory.
- **Bounded background work.** Hidden File Sync, Config Sync, database enumeration, conflict checks, and maintenance use smaller batches, bounded concurrency, or streams.
- **Smaller, cheaper client.** Log history, replication results, the same-change pair cache, and revision-history rendering are bounded; production compression runs two Terser passes.
- **Fork identity.** The distinct plug-in ID keeps upstream Community Plugins updates from replacing this fork.

The synchronisation engine and protocol are upstream work. The fork keeps their features and does not change the remote data format.

## Features

Self-hosted LiveSync synchronises a Vault through a server you control, using CouchDB, S3-compatible Object Storage, or WebRTC peer-to-peer. The fork keeps the upstream feature set:

- Efficient Vault synchronisation with minimal traffic.
- Conflict handling which automatically merges simple conflicts.
- Open-source server options, with end-to-end encryption.
- Customisation Sync for settings, snippets, themes, and plug-ins, and Hidden File Sync for `.obsidian` and other hidden paths.
- WebRTC peer-to-peer synchronisation, with a signalling relay for peer discovery. See [How peer-to-peer synchronisation works](./docs/p2p.md).

## How It Works

**Our local vaults remain collections of ordinary files.** We can open and edit them even if we stop using Self-hosted LiveSync.

The synchronisation engine splits file contents into chunks. It records each file’s path and the order of its chunks in the metadata for each revision. When we edit a note, our devices can reuse unchanged chunks and exchange the new chunks and updated metadata.

![Changing the meeting time in Trip.md from 09:00 to 10:00 creates chunk D. Device B receives D and the updated metadata, then reuses A and C to update the file.](images/livesync-chunks.svg)

This lets us transfer changes incrementally and avoid storing duplicate chunks. The revision history helps the plug-in detect concurrent edits and merge compatible changes. We can also enable end-to-end encryption.

### Synchronisation and backups serve different purposes

Synchronisation keeps our devices consistent. If we accidentally delete a note, that deletion can reach our other devices too. Backups let us keep an independent copy of our files.

We can use any backup solution we prefer. [Differential ZIP Backup (DiffZip)](https://github.com/vrtmrz/diffzip) can automatically back up our files in standard ZIP archives, so we can restore them without Self-hosted LiveSync. It also supports lightweight synchronisation by comparing individual files and selectively applying changes.

### Our data remains ours

We can also use the [Self-hosted LiveSync CLI](src/apps/cli/README.md) to access our synchronised data without running Obsidian.

**We should always be free to access, back up, or migrate our data and to stop using Self-hosted LiveSync without losing access to our files.**

For more about this design philosophy, see [Sovereign Synchronisation with Self-hosted LiveSync 1.0](https://fancy-syncing.vrtmrz.net/blog/0038-livesync-data-sovereignty) (in Japanese).

Find setup guides, troubleshooting, technical references, design decisions, and release history in the [documentation index](docs/README.md). Upstream versions of this page are available in [Japanese](./README_ja.md) and [Chinese](./README_cn.md).

## Status card

The orb and its card form the only status surface. There is no in-editor overlay and no status-bar item.

A compact 36 px orb in the top-right of the active note reports the current state — starting, ready, syncing, configuration sync, paused, offline, or error — using Obsidian theme colours and a state icon, with a live progress arc while replication is under way. Select it to expand the card.

The two screenshots below show the card during synchronisation with **Recent activity** open, and the compact card with that section collapsed.

| With **Recent activity** | Compact card |
| :---: | :---: |
| ![The status card during synchronisation. The state line reads Synchronising; the progress bar shows directional counts; the phase track reports Database and Vault scan as done, Customisations and Hidden files as Watching, Finalising as done, and Synchronisation as Synchronising. The Sync now, Open log, and Settings actions sit above the open Recent activity log, which lists the current status followed by recent entries.](docs/images/card-synchronising.png) | ![The compact status card with the Recent activity log collapsed, showing the same state line, directional progress bar, six-phase track, and actions.](docs/images/card-compact.png) |

For a CouchDB or Object Storage remote, the card head shows the configured automatic synchronisation badge after the brand: 🔗 for **LiveSync** mode, ⏰ for periodic synchronisation, ✨ for at least one event trigger, and 🛎 for manual synchronisation only. The badge describes the settings; it does not show whether the device is connected.

The state line gives the current state as a headline, followed by one line of detail. The detail is either a sentence, such as 'Watching for changes.', or the progress block, never both. While a start-up run is active, the progress block names the running stage and the overall percentage, for example 'Syncing customisations · 38%'. While synchronising, it shows directional counts, for example '↓ 420/1,000 · ↑ 50/200'. The bar tracks the smaller available directional fraction.

During start-up, the bar carries tick marks at 5 %, 15 %, and 90 %, which mark the boundaries between the start-up stages. A yellow warning banner appears below the state line while a warning is present. When queues still hold items, a **Backlog** line lists their counts, for example 'Backlog · 📥 3 📄 2'. It covers unprocessed transferred items, database and storage work, initial and retried chunk requests, customisation items, hidden files, and conflicts. Network, sync, and directional items are not included.

Below the backlog line, the phase track lists the five start-up phases and the synchronisation which follows, each with a dot and its own status:

- **Database** — opening the local database.
- **Vault scan** — scanning the Vault for files to track.
- **Customisations** — applying settings, snippets, and plug-ins.
- **Hidden files** — synchronising hidden files.
- **Finalising** — committing pending file events and marking the plug-in ready.
- **Synchronisation** — replicating with the remote.

Each row is pending, active, done, idle, needs attention, or failed. An active start-up phase shows its item counts, such as '1,575 / 4,934', or 'Running' while the count is unknown. Once start-up has completed, **Database**, **Vault scan**, and **Finalising** stay done, **Customisations** and **Hidden files** report 'Syncing' or 'Watching', and **Synchronisation** reports 'Catching up', 'Sending', 'Receiving', 'Preparing', 'Synchronising', 'Watching for changes', 'Paused', 'Offline', or 'Failed'.

The track animates only while the card is open: a highlight travels down the connector between the rows, the active dot carries a spinning arc and a pulsing halo, and an idle dot breathes. All of it stops when the card is closed and is disabled when the system asks for reduced motion.

Below the actions — **Sync now**, **Open log**, and **Settings** — a collapsible **Recent activity** section shows the current status text followed by the newest eight log lines, newest first, and scrolls within the card. Manual-sync, governor, and debug notices appear in this card instead of separate notice cards or toasts. Debug-info confirmations and persistent reminders use short, structured copy with a keyboard-operable button. The phase track replaces the six category rows from earlier releases.

| Indicator | Meaning |
| --- | --- |
| 🛏️ | Outgoing changes have not been verified against the destination yet. |
| 📤 | Outgoing changes are waiting to be sent, or local file work is pending. |
| ☕ | Outgoing changes are confirmed as sent. |
| 💭 | The outgoing check cannot establish whether all changes were sent. |
| 🪢 N | Number of files with unresolved conflicts. |
| ⚓ | No transfer is in progress: before the first connection and between completed replication runs. |
| ⏹ | The replication session is closed. |
| ⛵ | Starting synchronisation. |
| ⏩ | Comparing CouchDB change history, including entries already held locally. |
| 💤 | Waiting for changes, or an idle P2P peer. |
| ⚡ | Synchronisation in progress. |
| 📦↑ / 📦↓ | Object Storage journal packages being sent / received. |
| ⚠ | An error occurred. |
| ↑ / ↓ | Database document revisions sent / received. |
| 📲 / 🌐N | A finite remote operation is in progress / approximate remote requests in progress. |

Allow pending file operations to finish before closing Obsidian, especially after deleting or renaming files. See the [status display guide](docs/tips/status-display.md) for detailed progress counters and [CSS customisation](docs/tips/status-display.md#customising-the-bubble).

## Performance and resource usage

This fork contains client-side work to reduce memory growth and CPU load, particularly on mobile devices where Obsidian has a smaller memory budget. The changes do not alter the synchronisation protocol, the remote database format, or the settings schema, and add no dependencies.

At the time of the client-side performance work, a local production build (`npm run build`, `gzip -6 main.js`) recorded:

| Metric | Before | After | Change |
| --- | ---: | ---: | ---: |
| `main.js` | 4,089,451 B | 4,023,006 B | −1.62 % |
| `main.js` (gzip) | 1,161,862 B | 1,146,295 B | −1.34 % |
| Unit tests | 2,041 passed | 2,069 passed | — |

### RAM/CPU optimiser

A small resource governor admits work by priority class instead of letting every phase start at the same time. It is enabled by default and adds no dependency. Replication and SyncGuard stay outside the governor, so a load heuristic cannot defer synchronisation or weaken a guard.

| Setting | Desktop | Mobile |
| --- | ---: | ---: |
| Default state | enabled | enabled |
| Concurrent tasks: user / interactive / background | 4 / 2 / 2 | 2 / 2 / 1 |
| Concurrent tasks under pressure: user / interactive / background | 1 / 1 / 0 | 1 / 1 / 0 |
| Background queue | 32 | 32 |
| High-pressure threshold → release | 55 % → 45 % | 55 % → 45 % |

Priority classes:

- **user** — a command or UI action the user is waiting for. Always admitted.
- **interactive** — work started by the user's current activity. Admitted unless the device is loaded.
- **background** — sweeps, scans, and maintenance. Per-file work queues until a slot is free; periodic phases skip their tick instead. A phase that asks for the duplicate check is not queued again while it is already queued or running.

The governor switches to the high-pressure limits at a pressure of 55 % and returns to the normal limits at 45 %. Pressure combines the smoothed event-loop lag and long-task duration with the heap ratio where the browser still reports it. It is sampled every 500 ms and not at all while the application is hidden. After a user or interactive task runs for two seconds or longer, background work is held back for a few seconds so that the interaction finishes first. A background limit of 0 pauses background work rather than rejecting it.

Commands:

- **Toggle RAM/CPU optimiser** — switches the governor on or off for this device. A disabled governor passes every call straight through.
- **Show RAM/CPU optimiser status** — reports the state, level, pressure, in-flight and queued work, and the effective limits.

The state is kept per device in `localStorage` under `livesync-resource-governor-v1`. It is not part of the settings file and is not synchronised, because the memory budget belongs to the device.

### Read size guard

Every whole-file read the plug-in performs is checked against the file size first. The limit is 16 MiB on mobile and 64 MiB on desktop, and a non-zero **Maximum file size** setting lowers it further; its default of 50 MB therefore lowers the desktop limit to 50 MB, while the mobile limit stays at 16 MiB. A larger file is not read: the refusal is logged once per path at notice level and the read fails. Writes, listings, and metadata reads are not affected.

Reads performed by Obsidian itself — opening a note, rendering an embed, indexing the Vault — do not pass through the plug-in and cannot be intercepted, delayed, or refused. A file that crashes Obsidian natively is therefore fixed by excluding it with an ignore file or moving it out of the Vault, not by the guard.

The reasoning and the deliberate exclusions are recorded in the [resource governor ADR](docs/adr/2026_11_resource_governor.md).

### Memory

- The display log and the log history behind **Recent activity** are capped at 200 entries each, so a long session cannot grow them without bound.
- The replication result queue is keyed by document id in a `Map`, so re-queuing and removal are constant-time instead of scanning an array. Recovery snapshots are written at most once per second and are skipped when the queue is empty.
- The startup integrity check skips documents that are already deleted, reuses the blob it has built instead of reading the same content twice, and yields to the event loop every 128 documents.
- The same-change pair cache is capped at 4,096 entries with oldest-first eviction, which bounds the whole-map local storage write.
- Local database maintenance reads and deletes chunk documents in batches of 100; the database-wide garbage collection holds a lock for its whole run, and local PouchDB compaction runs once after the user-confirmed collection.

### Synchronisation and background work

- Hidden File Sync and Config Sync sweeps pause while the application is suspended, and resume with the existing on-resume scan.
- Hidden File Sync caps concurrent stat calls and batch items at 10, and merges untracked-file sets with a `Set` instead of repeated `indexOf` scans.
- Database file enumeration reads the metadata range in pages of 1,000 rows rather than one response containing the whole Vault.
- Config Sync reads its legacy (V1) range as a stream instead of materialising every document body.
- Conflict checking runs at most two checks concurrently. Each check can hold several full note bodies, so this is a memory bound rather than a throughput setting.
- Conflict state is only refreshed for the active file or a postponed conflict. Other checked files no longer trigger a metadata read and a global status event each.

### CPU and rendering

- Document History debounces revision slider input by 275 ms, so dragging produces one diff instead of one per input event.
- The sticky settings header uses an opaque background instead of a backdrop blur, and the warning band no longer runs an infinite background animation.

### Build

- Production compression runs two Terser passes. Class and function names, property names, and top-level bindings remain unmangled because the plug-in uses `constructor.name` for add-on discovery and diagnostic labels.

### Remaining upstream work

The following costs live in `@vrtmrz/livesync-commonlib` and are not changed by this fork:

- The chunk cache performs a linear content scan per chunk unless an independent encryption key is configured.
- `allChunks()` materialises every chunk body at once during local garbage collection.
- The chunk worker pool starts `floor(hardwareConcurrency / 2)` workers when the plug-in loads.
- Content comparisons materialise both sides as whole-file `ArrayBuffer` copies.
- The target-file filter cache is invalidated by every storage event.

## How to use

Self-hosting lets us choose a server we trust and manage it ourselves. Set up and maintain your own server, and keep it secure.

<a id="setup-workflows"></a>
<a id="what-you-need"></a>

### 1. Choose a synchronisation backend

Choose **CouchDB** or **Object Storage** for central storage, or use **WebRTC Peer-to-Peer (P2P)** without a central storage server. CouchDB and Object Storage are alternatives: choosing Object Storage does not require a CouchDB server. P2P can also run alongside either central backend; its connection is selected independently.

> [!TIP]
> **You can switch backends at any time**: Self-hosted LiveSync supports multiple connection profiles via **Saved connections** in settings. You can begin with a hosted option such as Fly.io or Cloudflare R2, and switch to your own server later without rebuilding your Vault files.

#### Backend comparison and decision guide

| Backend / Environment | LiveSync Mode<br>(Real-time continuous) | Sync while others offline | Mobile support<br>(iOS and Android) | Maintenance effort | Monthly cost example | Recommended for |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **CouchDB (Self-hosted)**<br>*(Own VPS, NAS, Docker, or Raspberry Pi)* | ✅ Full | ✅ Yes | ⚠️ Requires HTTPS (public or private endpoint)[^private-https] | High (manage OS, Docker, and backups) | Free (on existing hardware) | Users with home servers or private infrastructure |
| **CouchDB (Fly.io)**<br>*(Cloud container PaaS)* | ✅ Full | ✅ Yes | ✅ Out of the box (HTTPS included) | Low (scripted setup via notebook) | USD 0.00 within the Free plan's USD 5 monthly allowance (example usage ~USD 2.34 / mo in Ashburn)[^fly-pricing]<br>*(see [cost details](docs/setup_flyio.md#costs-before-deployment))* | Users wanting real-time sync without managing hardware |
| **Object Storage (S3 / R2)**<br>*(Cloudflare R2, AWS S3, or MinIO)* | ❌ Periodic or on-save only | ✅ Yes | Managed services: HTTPS included<br>Self-hosted: configure HTTPS | Managed services: bucket configuration<br>Self-hosted: manage the server and backups | USD 0.00 within R2 free allowances[^r2-pricing]<br>*(see [cost guide](docs/setup_object_storage_costs.md))* | Users who prefer Object Storage without server maintenance |
| **WebRTC Peer-to-Peer**<br>*(Direct device-to-device)* | ✅ Full *(while connected)* | ❌ Both devices must be online | ⚠️ Limited by OS background tasks | None (free public signalling relay) | Free (no server required) | Users who prefer no central storage server |

> [!NOTE]
> **How Object Storage request counts affect costs**:
> Unlike traditional file-synchronisation tools that scan every single file on each sync (generating thousands of `LIST` or `HEAD` operations), LiveSync uses **Journal Sync**. It packages only recent changes into compressed delta journals.
> **Routine checks do not inspect each Vault file**. Whether your Vault contains 100 or 50,000 files, the journal listing step of an idle check uses one LIST request. Synchronisation also checks the bucket and reads or updates synchronisation parameters and device records. Metadata and Chunks travel together in journal packages, so initial and incremental transfer counts depend on those packages. See [Object Storage transfers, request scaling, and service costs](docs/setup_object_storage_costs.md) for a calculation example covering journal listing and transfers, with control requests identified separately.[^r2-pricing]

The figures above are calculation examples. Prices and free allowances may change. Check the linked official pricing pages and recalculate costs for your chosen configuration before deploying.

[^fly-pricing]: December 2026 ([Fly.io resource pricing](https://docs.fly.io/about/pricing); [Free plan](https://docs.fly.io/about/free-plan)); Fly.io introduced a Free plan in November 2026, and new personal organisations created on or after 1 December 2026 start on it (existing personal organisations created before 1 December 2026 remain on the Developer plan separately). With a valid payment card accepted by Fly.io on file, the Free plan includes a USD 5 monthly usage allowance; exhausting it moves the organisation to pay-as-you-go Developer billing for the entire month. The example calculates one `shared-cpu-1x` Machine with 256 MB RAM and a 1 GB persistent volume in Ashburn (`iad`), running continuously for 30 days; eligible outbound data transfer counts towards the same allowance, while optional paid features are separate.
[^r2-pricing]: November 2026 ([Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)); Standard storage. Free allowances apply to the account's combined usage.
[^private-https]: A private HTTPS endpoint accessible only to your devices can be provided by services such as [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve). See the [Docker stack](docker/README.md#profile-details) for setup options.

<a id="prepare-your-chosen-backend"></a>

### 2. Prepare your chosen backend

Follow the setup guide for your selected method:

- **CouchDB**:
  - **Self-hosted**: deploy using the [Docker stack](docker/README.md) or follow [Your own server](docs/setup_own_server.md).
  - **Fly.io**: follow [Setup CouchDB on Fly.io](docs/setup_flyio.md) for a scripted cloud deployment.
  - **IBM Cloudant**: follow [IBM Cloudant setup](docs/setup_cloudant.md) for managed CouchDB hosting.
- **Object Storage**:
  - Follow [Object Storage Setup](docs/setup_object_storage.md) using Cloudflare R2, Amazon S3, or a self-hosted MinIO bucket.
- **Peer-to-Peer**:
  - Follow [Peer-to-Peer Setup](docs/setup_p2p.md) after reviewing the [P2P communication model](docs/p2p.md). No server provisioning is required when using the public signalling relay.

<a id="3-minute-setup---couchdb-on-flyio"></a>

For the Fly.io video walkthrough, see [automated setup](docs/setup_flyio.md#a-very-automated-setup).

If you would like to test WebRTC connectivity between your devices before setting up P2P, try the experimental [WebPeer browser utility](https://vrtmrz.github.io/obsidian-livesync/webpeer/) ([documentation](src/apps/webpeer/README.md)).

<a id="start-synchronising"></a>

### 3. Connect your devices and verify synchronisation

Regardless of your chosen backend, connecting your devices follows four straightforward steps:

1. **Prepare your backend** using the guide selected in Step 2 (not required for P2P with the public relay).
2. **Set up your first device**: install Self-hosted LiveSync and configure your connection and encryption using the appropriate guide:
   - For CouchDB: follow [Quick Setup](docs/quick_setup.md) to initialise the local and remote databases from your Vault.
   - For Object Storage: follow [Object Storage Setup](docs/setup_object_storage.md) to initialise the local database and upload its journals to your bucket.
   - For Peer-to-Peer: follow [Peer-to-Peer Setup](docs/setup_p2p.md) to initialise the local LiveSync database. P2P has no central remote database.
3. **Connect additional devices using a Setup URI**: on your working first device, run `Copy settings as a new Setup URI` from the command palette. Open that encrypted URI on your second device so it receives the identical encryption and connection profiles.
4. **Verify two-way synchronisation**: create a test note on your first device and confirm that it appears on the second. Then edit the note on the second device and confirm that the change reflects back on the first device. Configure optional features (such as customisation or hidden-file sync) only after this verification succeeds.

<a id="third-party-managed-couchdb-hosting"></a>
<a id="hosting-services-proposed-by-the-community"></a>

### Hosting services proposed by the community

> [!NOTE]
> The services below are operated by third parties. They are not official Self-hosted LiveSync services, and this project neither endorses nor recommends them. The providers proposed the listings in the table.

If you would rather not set up and maintain a server yourself, the following providers offer managed CouchDB servers which this plug-in can be configured to connect to:

| Provider | Offering |
| --- | --- |
| [Zenith Hosting](https://zenith.hosting/host/obsidian-livesync) | Managed CouchDB hosting. |

Your synchronisation data will reside on a server operated by the provider. Consider whether that is acceptable for your Vault, and review the provider's current terms, pricing, and data-handling policies before using the service.

## Tips and troubleshooting

- If you want a faster and simpler initial replication when setting up subsequent devices, see the [Fast Setup Guide](docs/tips/fast-setup.md).
- Configure [Hidden File Sync](docs/tips/hidden-file-sync.md) only after ordinary note synchronisation works.
- If Obsidian or LiveSync cannot start normally, use [Recovery and flag files](docs/recovery.md) before changing or resetting a remote database.
- Self-hosted LiveSync 1.0 requires Obsidian 1.7.2 or later. This fork is distributed through GitHub releases and BRAT, not the Community Plugins store; if you need an older Obsidian version, [open an issue](https://github.com/steimerbyte/obsidian-livesync/issues/new) with your version and platform.
- If you are having problems getting the plug-in working, see [Tips and Troubleshooting](docs/troubleshooting.md).

## Acknowledgements

The synchronisation engine and protocol come from the upstream Self-hosted LiveSync project. Thanks to its maintainer, vrtmrz, the many contributors and GitHub Sponsors, and JetBrains Community Programs for support of open-source projects.

## Development guide

Please refer to the [Development Guide](devs.md) for development setup, testing infrastructure, code conventions, and more.

## License

Licensed under the MIT License.
