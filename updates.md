# 1.0

Well then, everyone: it has been roughly a year since I declared the 0.25 beta. During that time, we have concentrated mainly on fixing defects and completing the features that the project needed.

Version 1.0 has been in mind for some time. We have now brought together the work intended to make it possible: stronger CI, more detailed tests, an E2E runner suited to synchronisation, and testing tools for physical devices. These now form a coherent Kit rather than a collection of isolated pieces. With those foundations in place, it seems that the time has finally come to reshape the structure of this repository.

None of this would have been possible without your issue reports, pull requests, sponsorship, and the support provided through OpenAI's Codex for Open Source. I would like to express my gratitude once again. As with every pull request contributed to the project, code produced with Codex and similar tools is reviewed and audited by me, vrtmrz. Anyone interested in how I manage that process can refer to my dotfiles.

This will call for your help once again. I would be very grateful for your co-operation as we build a sounder foundation for the project and its future development.

Earlier releases remain available in the 1.0 release history, the 1.0 preview history, the 0.25 release history, and the legacy release history.

## Unreleased

## 1.0.76

30th December, 2026

Merges upstream main (PR #1458).

### Miscellaneous

- The English Fly.io setup guide and the README pricing table now describe Fly.io's Free plan for personal organisations created on or after 1 December 2026, including its USD 5 monthly allowance, plan limits and billing transitions. Synchronisation behaviour is unchanged from 1.0.75.

## 1.0.75

29th December, 2026

Merges upstream 1.0.59 (PRs #1449, #1453, #1454; issue #1447; Commonlib 0.13.0).

### Fixed

- Automatic synchronisation settings now apply even when CouchDB is unreachable when Obsidian is opened. ([#1447](https://github.com/vrtmrz/obsidian-livesync/issues/1447))
    - With end-to-end encryption enabled, a failed remote Chunk safety check no longer blocks Periodic Sync or LiveSync mode. If only the local check succeeds and finds insecure Chunks, the notice reports the remote count as unknown.

### Improved

- The status card now tracks whether this device has changes still to send and how many files have unresolved conflicts, using the outgoing and conflict status introduced in Commonlib 0.13.0.
    - The outgoing indicator follows the configuration, and local file work is shown as pending without clearing an uncertain upload. Unresolved conflicts appear in the status details and recent activity.
    - Related items wrap together in narrow editors for the upstream status display; this fork uses the status card, so the `livesync-stat-item` CSS selector change does not apply.

## 1.0.74

28th December, 2026

### Fixed

- **Check server requirements** now accepts spaces around the commas in `cors.origins`, as CouchDB does. ([#373](https://github.com/vrtmrz/obsidian-livesync/issues/373))
    - It also accepts a list which contains `*`.

## 1.0.73

25th December, 2026

Merges upstream main (PR #1446).

### Miscellaneous

- The CLI end-to-end Journal chunk recovery test now checks that a second Fetch restores the literal `\f` marker file byte-for-byte, including without a final newline, and that a fresh CLI process reads the exact content. Synchronisation behaviour is unchanged from 1.0.72.

## 1.0.72

24th December, 2026

Merges upstream 1.0.58 (PRs #1381, #1440, #1441, #1442, #1443, #1444; issues #1056, #1401, #1439; Commonlib 0.12.0, Trystero 0.27.0, ValueStore 0.2.1).

### Fixed

- A manual sync no longer interrupts continuous CouchDB synchronisation as it starts. ([#1401](https://github.com/vrtmrz/obsidian-livesync/issues/1401))
    - If we request a sync between the initial pull and the start of live replication, LiveSync skips the manual request and keeps continuous sync running.

- Reopening a P2P room now waits for the previous session to close.
    - The previous session can no longer remove the new session’s subscriptions after we reconnect.

- On iOS, LiveSync now preserves the UTF-8 byte order mark (BOM) when importing and rescanning text files. ([#1056](https://github.com/vrtmrz/obsidian-livesync/issues/1056))

- Object Storage sync now preserves a literal `\f` at the start of a Chunk, for example in the LaTeX command `\frac`. ([#1439](https://github.com/vrtmrz/obsidian-livesync/issues/1439))
    - Updating does not repair Chunks already stored incorrectly on a device. If a note was affected, please pause synchronisation, back up all copies, and follow the [Fetch recovery steps](docs/troubleshooting.md#object-storage-drops-characters-from-a-note).
    - Some older records remain ambiguous when LiveSync cannot verify the Chunk ID.

### CLI

- The CLI reduces disk writes during synchronisation by saving only changed key-value pairs and queue entries. ([PR #1381](https://github.com/vrtmrz/obsidian-livesync/pull/1381))
    - When we first open each Vault with the updated CLI, it imports any existing `keyvalue-db.json` into `keyvalue-db.sqlite` and renames the original file to `keyvalue-db.json.imported`.

### Acknowledgements

- Thank you, @ndbroadbent, for helping reduce disk writes in the CLI. ([PR #1381](https://github.com/vrtmrz/obsidian-livesync/pull/1381))

### A note on P2P compatibility

Trystero 0.27.0 uses a transport which is incompatible with Trystero 0.26.x and earlier. Before we resume P2P synchronisation, please update Self-hosted LiveSync to the same version on all devices, including any CLI and WebPeer clients we use.

## 1.0.71

19th December, 2026

Merges upstream 1.0.57 (PRs #1424, #1430, #1433, #1435, #1436, #1437, #1428; Commonlib 0.11.0).

### Fixed

- Notes moved with another tool are less likely to reappear at their old paths after a restart. ([#1424](https://github.com/vrtmrz/obsidian-livesync/issues/1424))
    - Self-hosted LiveSync now picks up moves and deletions that Obsidian reports while the plug-in is reading the note.
    - Copies that have already reappeared stay in the Vault.

- A completed or cancelled Rebuild no longer prompts us to repeat it after a restart. ([#1434](https://github.com/vrtmrz/obsidian-livesync/issues/1434))
    - When Obsidian's trash setting was `null`, the file that scheduled the Rebuild could remain in the Vault.
    - If a Rebuild or Fetch flag remains, the plug-in names the file and stops before announcing completion or restarting.

### Improved

- We can now prevent accidental mass deletions when a Vault is only partly available. ([Commonlib #78](https://github.com/vrtmrz/livesync-commonlib/issues/78), [PR #1428](https://github.com/vrtmrz/obsidian-livesync/pull/1428))
    - If too many files are missing at start-up, the plug-in asks before recording them as deleted.
        - The limit is ten files or 10% of tracked files rounded up, whichever is greater. At or below the limit, the scan can still record deletions without asking.
    - If a backup is still being restored or a shared folder is unavailable, choose **Keep Self-hosted LiveSync stopped**.
    - If we deleted, moved, or renamed the files on purpose, choose **Record the deletions this once**.
        - The list shows up to 1,000 paths. **Confirmation covers all missing files, including those not shown.**

- More robust handling of conflicting edits
    - We can review each version in Document History and choose **Save revision copy** from the **…** menu before resolving the conflict.
    - If a deleted revision still holds the note, **Restore retained content** brings it back. The note synchronises without an extra edit.
    - Moving or deleting a note preserves edits received from other devices but not yet written to the Vault.
    - Hidden File Sync refreshes an open JSON comparison when we edit the same file locally.

- We can now connect to CouchDB through an authenticating proxy without saving a username or password. ([#1416](https://github.com/vrtmrz/obsidian-livesync/issues/1416))
    - Leave both **Username** and **Password** blank and keep **Use JWT Authentication** off.
    - Setup asks before connecting. The plug-in still sends any custom `Authorization` header.

- More settings and recovery instructions are available in Simplified Chinese. ([PR #1421](https://github.com/vrtmrz/obsidian-livesync/pull/1421))
    - These include the Object Storage prefix check and the options for recovering missed changes.

### Sunset

- If Self-hosted LiveSync finds a file in the original inline format, we should convert it manually.
    - Normal synchronisation now skips these files.
    - Choose **Convert old file format** in the notice, or run **Select an old-format file to convert** from the command palette.

### CLI

- `daemon` and `mirror` now stop before recording a large number of deletions at start-up. ([Commonlib #78](https://github.com/vrtmrz/livesync-commonlib/issues/78), [PR #1428](https://github.com/vrtmrz/obsidian-livesync/pull/1428))
    - Above the same limit as in Obsidian, the command exits with code `1` and lists the first ten paths on standard error. `--verbose` lists them all.
        - Even with `--verbose`, a retry can record deletions if the count falls to the limit or below.
    - For intentional deletions, add `--ignore-offline-deletion-limit` for that run only.
        - This includes files that have gone missing since we checked. Keep the option out of unattended scripts and services.

### Acknowledgements

- Thank you, @MinsehKim, for helping prevent accidental deletions in the plug-in and CLI. ([Commonlib #78](https://github.com/vrtmrz/livesync-commonlib/issues/78), [Commonlib PR #253](https://github.com/vrtmrz/livesync-commonlib/pull/253), [PR #1428](https://github.com/vrtmrz/obsidian-livesync/pull/1428))
- Thank you, @zeshuochen, for updating the Simplified Chinese translation. ([PR #1421](https://github.com/vrtmrz/obsidian-livesync/pull/1421))

## 1.0.70

15th December, 2026

Merges upstream 1.0.56 (PRs #1421, #1427, #1425, #1420, #1423; issues #247, #248, #1408) and Commonlib 0.10.1.

### Fixed

- **We can now [recover missed Object Storage changes](https://github.com/vrtmrz/obsidian-livesync/blob/1.0.56/docs/troubleshooting.md#an-object-storage-change-is-missing-after-synchronisation) without clearing transfer history.**
    - **We no longer skip unsent changes when an interrupted upload resumes.** ([Commonlib #247](https://github.com/vrtmrz/livesync-commonlib/issues/247))
        - If an upload stopped partway through a batch, the next sync could skip the rest of that batch.
        - The sending device now checks the unfinished batch again and sends the remaining changes.
        - For changes missed before updating, use **Maintenance → Syncing → Rescan local changes and send** on the original device (`journal-rescan send` in the CLI). This can send changes still in its local database, including new edits.
    - **We no longer miss changes just because a newer upload arrived first.** ([Commonlib #248](https://github.com/vrtmrz/livesync-commonlib/issues/248))
        - The plug-in now looks back one hour on each sync and checks every page of the listing.
        - Longer delays or differences between device clocks can still put a change outside that window. To check all retained Journals, use **Maintenance → Syncing → Rescan remote Journals and receive** on the affected device (`journal-rescan receive` in the CLI). This sends no local changes.

### Improved

- **We can check the [folder prefix](https://github.com/vrtmrz/obsidian-livesync/blob/1.0.56/docs/settings.md#file-prefix-on-the-bucket) before testing or saving an Object Storage connection.**
    - A prefix such as `notes` also matches `notes-old/`. When setting up or editing a connection, we can now add the trailing slash, keep the prefix as typed, or go back and edit it.
    - Existing connections keep their saved prefixes.

### CLI

- **We can now use Fast Fetch from the CLI.**
    - `fetch-fast --force` can stream data from CouchDB to replace the local database and apply the result to the Vault. If interrupted, the next invocation starts from the beginning.
    - Applying remote deletions to the Vault ([#1408](https://github.com/vrtmrz/obsidian-livesync/issues/1408))
        - `fetch --force` can leave a file in the Vault after it was deleted on another device. Its behaviour is unchanged.
        - To remove these files, use `fetch-fast --force --delete-remote-deleted`. This requires a retained, conflict-free deletion record for each file.
        - **Please back up local edits first.** This option can delete files with newer, unsynchronised changes.
- To replay Journals, `journal-reset <send|receive|both> --force` clears the selected local history. The reset itself transfers nothing and leaves the bucket untouched.

## 1.0.69

14th December, 2026

Merges upstream 1.0.55 (PRs #1419, #1418, #1410; issues #1407, #1398, #1389) and Commonlib 0.10.0.

**Before updating**, finish any initial Fetch that the previous version started.

### Fixed

- Setup continues correctly after Obsidian restarts ([#1407](https://github.com/vrtmrz/obsidian-livesync/issues/1407))
    - The welcome message no longer reappears with the wizard unfinished.
    - Joining an existing remote opens the Fetch options; initialising a remote from this Vault opens the Rebuild confirmation.
    - A manual pause made before setup stays in place if the wizard cannot save the settings.
    - If the list of pending file updates cannot be read, it is left intact on shutdown instead of being discarded.

- Emoji survive synchronisation with the legacy V1 splitter (Commonlib PR [#256](https://github.com/vrtmrz/livesync-commonlib/pull/256), [#1389](https://github.com/vrtmrz/obsidian-livesync/issues/1389))
    - A character split across two Chunks no longer appears as two replacement characters on other devices.
    - Characters already lost in earlier transfers cannot be restored.

- File filters can include paths with spaces (Commonlib [#246](https://github.com/vrtmrz/livesync-commonlib/issues/246))
    - Regular expressions now retain literal spaces, so `^Private Notes/` no longer matches `PrivateNotes/`.
    - Review any pattern that relied on spaces being removed, and check whether excluded files were uploaded.

- Saving settings in the background no longer interrupts number entry: the **Minimum interval for syncing** field keeps focus after the first digit.

### Improved

- Synchronisation stays paused when the plug-in cannot verify the local database ([#1398](https://github.com/vrtmrz/obsidian-livesync/issues/1398))
    - An empty database can still open in place of the original. The plug-in checks its identity before assigning a new node ID, and pauses file updates if the check fails. Close the warning to stay paused, or restart Obsidian to check again. A scheduled Fetch or Rebuild still opens its confirmation first.
    - Fast Fetch resumes from its saved position in the same database. If the name matches but the database ID differs, synchronisation stays paused.
    - **Delete** in **Maintenance** keeps the record of the previous database, which can trigger a mismatch warning after restart.

- `redflag.md` stops the plug-in before it opens the local database. Place it at the Vault root, then restart Obsidian. The log and Report remain available, and both reset actions stay disabled while the database is closed.

- Changing one or both Scram switches in **Hatch** now asks for a single restart.

- Returning to setup or restoring settings no longer needs to discard the local database
    - **Back to non-configured** in **Hatch** keeps the saved settings and the local database. **Discard** in **Maintenance** resets settings and the local database, then restarts Obsidian; Vault files and remote data stay in place.
    - A Setup URI or QR code can be imported with **Apply settings only (advanced)**, without a Fetch, Rebuild, or restart. Use it only on a device with compatible synchronisation data.
    - Both paths discard unsaved settings edits on confirmation.

- **P2P Sync : Open P2P Status** is available before the first profile exists. Select **+** (**Create P2P remote**).

### Miscellaneous

- Transferred QR codes now record whether **Batch database update** is enabled as well as its minimum delay. Generate a new code on both updated devices to carry both values.
- Updated Commonlib to 0.10.0. The fork's reflection queue keeps coalescing documents by id, and the shared processor now applies the fork's bounded mobile concurrency to the restructured apply path.

### Acknowledgements

- Thank you, @NginxL, for keeping emoji intact in the V1 text splitter.

## 1.0.68

5th December, 2026

### Changed

- The status card now shows the current state, a progress bar with tick marks for the start-up stages, a warning banner, a backlog line, and a collapsible **Recent activity** log. The six category rows are gone, and the **Log** action is now **Open log**.
- A phase track below the state line reports each phase of the plug-in with its own status: Database, Vault scan, Customisations, Hidden files, Finalising, and Synchronisation. It animates while the card is open and stops when the card is closed or the system asks for reduced motion.

## 1.0.67

5th December, 2026

Merges upstream 1.0.54. It contains no functional change: the release updates dependencies to resolve the advisories reported by npm audit.

### Maintenance

- Updated dependencies to clear the advisories reported by `npm audit`.
    - `terser` 5.39.0 to 5.51.4, `minimatch` 11.0.3 to 11.0.10, and the `test-exclude` override of `glob` from 14.0.3 to 14.0.7.
    - `npm audit` reports no vulnerabilities for the resulting dependency tree.

## 1.0.66

4th December, 2026

Merges upstream main after 1.0.53 (PRs #1400, #1376; issues #1393, #1390) and Commonlib 0.9.1. This resolves the known issue about files from outside the Vault that 1.0.65 documented.

### Fixed

- Fewer repeated 'Could not reconcile' notices when returning to Obsidian on iOS ([#1393](https://github.com/vrtmrz/obsidian-livesync/issues/1393))
    - After unlocking the device or switching back to Obsidian, an active Vault scan waits for the local database check. If the connection has closed and recovery succeeds, the scan continues with the reopened database.
    - If individual files still fail, the scan summary shows how many were affected. Their paths are available in the log.

- Excluding files opened from outside the Vault in Obsidian ([#1390](https://github.com/vrtmrz/obsidian-livesync/issues/1390), [Commonlib PR #244](https://github.com/vrtmrz/livesync-commonlib/pull/244))
    - The built-in filter excludes paths beginning with `file:` regardless of case, including Windows paths such as `file:C:/…`.
    - Previously stored `file:` records remain in the database and may still be transferred by database replication.

### Improved

- Unified synchronisation exclusions in Obsidian under Git's `.gitignore` syntax ([settings guide](https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/settings.md#ignore-files), [Commonlib PR #251](https://github.com/vrtmrz/livesync-commonlib/pull/251)).
    - **Use ignore files** applies this syntax to every configured ignore file for both normal and hidden files. Keep Docker rules and LiveSync rules in separate files when both kinds are needed.
    - Review existing patterns before synchronising with the update. To keep Obsidian workspace files excluded, replace `.obsidian/{workspace,workspace-mobile}.json` with one line for `.obsidian/workspace.json` and another for `.obsidian/workspace-mobile.json`.

- Expanded Traditional Chinese coverage in settings, setup, and database recovery ([PR #1376](https://github.com/vrtmrz/obsidian-livesync/pull/1376))
    - When **Display Language** is unset, the plug-in selects Traditional Chinese if Obsidian uses it.

### Miscellaneous

- Updated Commonlib to 0.9.1 (upstream 0.8.1 to 0.9.1). It adds the `.gitignore`-syntax unification, the `file:` external-path exclusion, and the direct database-client synchronisation parameter fix. Review ignore patterns before syncing; see **Improved** above.

### Acknowledgements

- Thank you, @nimula, for completing the Traditional Chinese localisation.
- Thank you, @Herselfta, for adding the external-file exclusion to Commonlib ([Commonlib PR #244](https://github.com/vrtmrz/livesync-commonlib/pull/244)).
- Thank you, @hugocowan, for fixing how direct database clients retrieve their synchronisation parameters in Commonlib ([Commonlib PR #239](https://github.com/vrtmrz/livesync-commonlib/pull/239)).

## 1.0.65

1st December, 2026

Merges upstream 1.0.53 (PRs #1395, #1394, #1386; issues #1378, #1380) and Commonlib 0.8.1.

### Known issue

- Files from outside the Vault can enter synchronisation ([#1390](https://github.com/vrtmrz/obsidian-livesync/issues/1390))
    - When a file from outside the Vault is edited in Obsidian, LiveSync can save its contents as a `file:` record in the local database.
    - **Workaround.** On each device, open **Selector** → **Normal Files** → **Non-Synchronising files**, add `^[Ff][Ii][Ll][Ee]:` as a separate pattern, and select **Apply**.
    - This excludes matching paths from new local database writes and normal Vault reflection on that device. Existing records remain in the database and may still be uploaded during later synchronisation.

### Fixed

- After a conflict caused by a case-only rename, the dialogue lets you choose which filename to keep. (Upstream #1378, #1395)
    - Each revision shows its recorded spelling, and choosing one keeps its filename and content together.
    - When two text versions in the same folder differ, **Concat both as…** chooses the filename for the combined text.
    - If the chosen filename now points to a different file, both versions stay available for review. Automatic merges and **Concat both** keep the combined text in the original file when an earlier spelling now points elsewhere.

- **Use Local** and the other device's button in Customisation Sync save the selected version, including an empty CSS snippet; **Cancel** leaves the file as it was. (Upstream #1394)

- Applying a theme or plug-in file set from one device keeps that device's files together, such as a plug-in's script and manifest. Binary files keep their original bytes, and files found only on the receiving device stay in place. (Upstream #1394)

- `deploy-server.sh` continues when a Fly.io region is specified before running it. (Upstream #1386)

### Improved

- Bursts of local file changes produce fewer repeated writes: pending storage events are kept in ordered, persistent buffers that survive a restart, and a group that cannot be queued is reported while later changes still synchronise. (Upstream #1380, #1395, Commonlib 0.8.1)
    - Once file activity settles, restart Obsidian for its usual Vault scan, or run **Scan storage and database again** with advanced features enabled. If a rename was missed, check both filenames after scanning; the old name may reappear if its deletion could not be established.

- Applying a new **Database suffix** restarts Obsidian before LiveSync opens the selected local database. (Upstream #1395)

### CLI

- Resolve a conflict between a deletion and an edit: `info` marks the deletion, and `resolve` accepts either revision. (Upstream #1395)

### Miscellaneous

- Updated Commonlib to 0.8.1 (upstream 0.8.0 and 0.8.1). It adds filename-case conflict detection, ordered persistent storage-event buffers, and customisation set application support. No setting changes outside the new database suffix behaviour are required.

### Acknowledgements

- Thank you, @caioniehues, for the Fly.io deployment fix.
- Thank you, @levity, for avoiding full Vault scans during case-insensitive CLI file lookups (#1347).

## 1.0.64

23rd November, 2026

### Miscellaneous

- Upstream 1.0.52 is documentation only. The 1.0.47 release history now also lives in the 1.0 release history, and the file reflection recovery design records the offline-start follow-up as released in 1.0.52 with Commonlib 0.7.0. Synchronisation behaviour is unchanged from 1.0.63.

## 1.0.63

22nd November, 2026

### Fixed

- In CouchDB LiveSync mode, an offline start can recover when the device returns online with the Vault in the foreground. A continuous start that failed because of a confirmed connection problem is tried once on that return. Its initial pull lets waiting files resume through the usual recovery process. (Upstream main, #1224)

- When both **Customisation Sync** and **Hidden File Sync** are enabled, **Customisation Sync** owns **Selective** items (including items with the default mode) and **Flagged Selective** items. Hidden File Sync no longer uploads these files, overwrites them, or resolves their conflicts. (Upstream main, #825)
    - Ownership follows the current mode even when the saved file list is empty or outdated, so a paused item also covers files the recorded list has not enumerated.
    - **Ignore** excludes the item from both features, **Automatic** delegates the item to **Hidden File Sync** while still obeying its target and ignore patterns (displaying a Notice when chosen if any files are excluded by those patterns), and disabling **Customisation Sync** returns hidden files to **Hidden File Sync**'s own selectors.

### Improved

- The sync display shows when a Replicator has yet to connect (`⚓`), a session has closed (`⏹`), or a finite transfer has completed (`✅`). CouchDB and P2P show sequence progress as a countdown to `(0)`. (Upstream main, #1224)

## 1.0.62

21st November, 2026

### Improved

#### Chunking

- Splitting large files with V3 Rabin-Karp chunking reads a Blob in blocks of up to 1 MiB as Chunks are produced, instead of loading the whole Blob into memory first. (Upstream main, Commonlib 0.7.0)
    - Small files which fit within one block are read directly without creating a block iterator, and prepared Chunk batches pass straight to the writer without an extra array copy.

### Miscellaneous

- Updated Commonlib to 0.7.0 and `octagonal-wheels` to 0.1.57. (Upstream main)
    - Commonlib 0.7.0 supplies the block-wise Blob reading behind the change above, adopts `@vrtmrz/rpc` 0.1.0 for hosted P2P rooms, publishes replication statistics as immutable snapshots carrying `statsUpdatedAt`, and reports a refused automatic resume as an offline or remote-transport failure rather than a generic one.
    - No setting changes and no migration are required.

## 1.0.61

20th November, 2026

### Improved

#### Setup and recovery

- Adding a device now reviews the automatic synchronisation settings which Fetch disables, and how to restore them, before the restart is chosen. (Upstream main, #1367)
    - The existing-user dialogue offers only **Next**; the restart is a separate confirmation naming the action, so the settings review and the restart are two distinct decisions.
    - CouchDB and Object Storage point to **Sync Settings**, P2P points to **P2P Status**. Both ask you to wait for the files and review them before automatic options are re-enabled. Fetch still does not restore the previous mode, so the bubble shows 🛎 after a Fetch.
- Fetch which stops on a file body or chunk marked as encrypted in a format this E2EE reader cannot decode now explains how to recover, instead of reporting a bare error. (Upstream main, #1365)
    - In Obsidian, a notice offers **View recovery steps** and names the rebuild action in your language. The CLI prints the same steps with the `rebuild --force` and `fetch --force` commands.
    - This reports a recovery route; it does not decrypt or repair the affected documents. Fetch continues to fail until the remote database has been rebuilt from a device whose Vault holds the needed files.

### Miscellaneous

- Updated Commonlib to 0.6.1, which supplies the unsupported-format error and the Fetch failure reporting this guidance relies on. (Upstream main, #1365)

## 1.0.60

19th November, 2026

### Documentation

- Adopted upstream's 1.0.51 release finalisation. (Upstream 1.0.51)
    - The code of that release was already shipped here in 1.0.59; upstream published it as 1.0.51 the following day without further source changes.
    - The recovery guide is reorganised around the now-published designs: local database connection recovery and file reflection recovery are recorded as accepted and included in 1.0.51 with Commonlib 0.6.0. Physical iPhone recovery remains unverified.
    - **Review files which could not be reflected** is documented as its own settings reference, including when the automatic retry applies.
    - The Review Harness diagnostics for database connection loss, background events, and transaction aborts are documented individually; a run with no observed failure does not establish that recovery works.
    - The 1.0 release history now holds the 1.0.46 notes, which moved out of this file.
    - No action is required for users. Behaviour is unchanged from 1.0.59.

## 1.0.59

18th November, 2026

### Improved

#### Synchronisation

- The configured automatic synchronisation is now visible, including after Fetch or Rebuild. (Upstream main, #1361)
    - The bubble's live status line shows a badge ahead of the transfer status: 🔗 LiveSync mode, ⏰ Periodic synchronisation, ✨ at least one event trigger, or 🛎 manual synchronisation only. Enabled groups appear together, so `⏰ ✨` means periodic and event synchronisation are configured.
    - The badge describes the settings; it does not establish that the device is connected or that file and database reflection is enabled. Unconfigured Vaults and P2P main remotes do not show it.
    - Fetch and Rebuild disable automatic synchronisation and do not restore the previous mode, so the badge then shows 🛎.
    - This fork shows the badge in the bubble only. Upstream draws it in the status bar and the editor overlay as well, surfaces this fork replaced with the bubble in 1.0.51.

- Recurring plug-in version notices can be muted per device from **Joined devices** using **Mute version notices**, and reversed with **Unmute version notices**. (Upstream main, #1349)
    - The choice is retained for this Vault on this device. Synchronisation compatibility checks remain enabled, and device records can still be removed under **… → Forget device record…**.
    - This matters more here than upstream: the fork's version numbering runs ahead of plain upstream (1.0.59 against upstream 1.0.50), so any device still on an upstream release reports a version difference.

### Fixed

- The Docker Compose sample can re-run initialisation on an already configured CouchDB server and retain authentication and CORS settings when the container is recreated. (Upstream main, #1356)
    - The initialisation check now authenticates, and a dedicated volume preserves runtime configuration. When updating an existing stack, save and transfer its settings as described in [Data & Backup](docker/README.md#data--backup) before recreating CouchDB.
- CLI file lookups avoid repeated full Vault scans when locating files which have not arrived locally or have already been deleted. (Upstream main, #1347)
    - Applies to Legacy file identity (`pathNormalizationVersion: 0`) with case-insensitive file-name handling. Matching directory branches are listed instead of scanning unrelated Vault subtrees.
- Changes to files registered as **Ignore** or **Automatic** no longer create Customisation Sync snapshots during configuration scans. (Upstream main, #1359)
    - Existing snapshots are retained. Exclusions still depend on each item's recorded file list; this change does not repair empty or outdated lists.
- Hidden File Sync respects Customisation Sync's **Ignore** and **Selective** selections for registered paths containing uppercase letters. (Upstream main, #1359)

### Recovery (in progress)

- An unavailable local database can be reopened before synchronisation resumes, after a read of its current connection fails. Local file dispatch is held during replacement; failed completion requests an Obsidian restart. (Upstream main, #1360)
    - Controlled Linux Obsidian recovery tests pass. Recovery on a physical iPhone remains unverified upstream.
- Ordinary files which could not be reflected are retained. Failures at known local database or remote content-read boundaries are eligible for one automatic retry after the required resources recover. Failures without an established retry condition, and remaining failed attempts, are available through 'Review files which could not be reflected', including the Hatch action. (Upstream main, #1224, #1360)
    - Native request failures carry their origin without relying on their message text. Reopening the same local database preserves retained work and consumed retry allowances.
    - This work arrives together with Commonlib 0.6.0, which it requires.

### Developer tools

- The Review Harness adds individual guided diagnostics for controlled database connection loss and app background events. They record observations only; a run with no observed failure does not establish that a fix worked or provide automatic product recovery. (Upstream main, #1360)

### Miscellaneous

- Updated dependencies, including Commonlib 0.6.0.
- The fork's reflection queue coalesces and releases documents by document id, so a repeated remote change replaces its queued predecessor instead of appending to it.

## 1.0.58

14th November, 2026

### Miscellaneous

- Adopted the upstream source layout reorganisation. (Upstream main, `73adfe3a`)
    - Behaviour is unchanged. The moved files are byte-identical to their previous forms; only import paths and the source-layout guidance in `AGENTS.md`, `devs.md`, and the replicator architecture design document changed.
    - Host-independent helpers now live under `src/common/core/`, feature-owned helpers sit with their owners, and connection checks moved to `src/modules/features/SetupWizard/connection/`.
    - The fork's own divergences were carried over: the status bubble keeps importing the relocated settings dialogue helper, and the CLI periodic-sweep test mocks the relocated community plug-in helper.
    - No action is required for users.

## 1.0.57

13th November, 2026

### Improved

#### Synchronisation

- File-name collision checks no longer rebuild the whole path map after a content-only edit. (Upstream 1.0.50)
    - The plug-in keeps file-name membership from Obsidian's Vault listing and file events.
    - Actions that delete older revisions, such as resolving conflicts by the newer file, read a fresh listing first and abort before removing anything if that listing fails.

### Fixed

#### P2P synchronisation

- Later P2P changes can reach following devices when an earlier change notification was ignored before the peer was accepted. (Upstream 1.0.50, #1247)
    - Change notifications no longer wait for a reply from the receiving device. A missed final notification still requires a later change or explicit synchronisation.

### CLI

- CLI daemon collision checks no longer enumerate every file and its metadata after each content edit. (Upstream 1.0.50)
- CLI Vaults whose root or parent directories have dot-prefixed names now synchronise, including through symlinks that resolve to those locations. Startup scans and live monitoring apply the same exclusions within the Vault. (Upstream 1.0.50, #1340)
- `--include-db-like-dirs` includes ordinary directories with database-like names on each invocation. Database storage entries, hidden entries, and user ignore rules remain excluded. (Upstream 1.0.50)

### Miscellaneous

- Updated dependencies, including Commonlib 0.5.0.

## 1.0.56

12th November, 2026

### Encryption

#### Changed

- With E2EE enabled, CouchDB documents containing unencrypted file content are now rejected by default. (Upstream 1.0.49)
    - To retain the previous behaviour for third-party integrations that intentionally write plaintext, expand **Advanced** in the E2EE dialogue and enable **Accept unencrypted content**. The setting is off by default.
    - Enabling it allows anyone with write access to the remote database to supply plaintext file content. Content sent by this plug-in remains encrypted.
    - The setting is included in exported settings Markdown, Setup URIs, and QR codes. Changing this setting alone does not require Fetch or Rebuild.

### Miscellaneous

- Updated dependencies, including Commonlib 0.4.3.

### Acknowledgements

- @Hama1cco, for reporting plaintext content acceptance with E2EE enabled upstream.

## 1.0.55

11th November, 2026

### Fixed

#### Synchronisation and recovery

- Ordinary start-up scans can now apply retained database deletions to Vault files whose content is confirmed unchanged. (#1338)
    - Files with local changes or insufficient provenance remain available for review.
    - Interrupted provenance and scan-record cleanup is retried from existing local state during a later scan.
    - The shared CLI and web app composition remains opted out of deletion recovery; only the Obsidian host enables it.

## 1.0.54

10th November, 2026

### Fixed

#### Synchronisation and recovery

- A temporary read failure no longer leaves synchronisation blocked until Obsidian restarts. (#1331)
    - A related file change or **Apply pending changes now** retries the failed operation against the current Vault contents.

- Fetching into a Vault that already holds the fetched files no longer fails repeatedly against CouchDB. (#1329, #1332)
    - With **Fetch chunks on demand** enabled, missing Chunks are retrieved when needed. The same fix applies when Fast Setup falls back to Standard Fetch.
    - **Use Only Local Chunks** remains respected. Unavailable content keeps Fetch incomplete for retry.

### CLI

- A repeated CouchDB Fetch into an existing Vault now completes instead of failing again. (#1329)
    - Content checks retrieve missing Chunks where **Fetch chunks on demand** is enabled, and **Use Only Local Chunks** remains respected.
    - Incomplete Fetch operations retain their recovery state.

## 1.0.53

9th November, 2026

### Fixed

#### Synchronisation and recovery

- Receiving devices no longer reject newly saved files with 'seems to be corrupted! Writing prevented' because rapid edits left the sender's cached file size out of date. New saves record the byte length of the content actually read. (#1324)
    - Existing incorrect size records need explicit repair. Use **Inspect conflicts and file/database differences** → **Correct recorded file size** when the readable current database revision has no conflicts and matches the Vault exactly. The correction retains the file content and timestamps.

#### CLI

- The CLI daemon now starts even when hidden directories in the Vault are unreadable. Vault scans skip these directories, which remain excluded from synchronisation. (#1325)
- The daemon now detects files written into newly created folders during a burst of writes, including files renamed from temporary names, without requiring a restart. (#1328)
    - The CLI requires Node.js 22.22 or later. The Docker image includes its own runtime.

### Improved

#### P2P synchronisation

- We can inspect the latest relay, peer, and synchronisation observations in **P2P Status**. Expand **Diagnostic summary** below **Stats**; detailed observations start collapsed.
    - Enable **Diag** to show diagnostic events in the Log Pane without status-bubble updates or notifications. Opening the Log Pane also displays its buffered messages.
    - Unobserved information is labelled explicitly. An open room does not establish relay acceptance; relay rejection details remain unavailable through the diagnostic summary.
- We can see sent (↑) and received (↓) database document revision counts in the P2P panes and status bubble. Counts include Metadata and Chunks, rather than Vault files.
    - Directional ⏩ labels show changes-feed comparison progress, including when no revisions need transferring. Each label disappears three seconds after its count last changes; its absence alone does not establish completion. Peers without document statistics retain sequence values labelled `seq`.
- Peer actions and long device names now fit narrow panes. Larger buttons and wrapped labels keep the controls readable and usable.
- The updated transport incorporates upstream improvements to peer discovery after relay reconnection, missed signalling messages, and stale connections after rejoining or waiting. Connection offers are created on demand.
    - All communicating devices in our P2P group, including CLI and WebPeer clients, must be updated together before P2P synchronisation resumes. Trystero 0.26.0 cannot exchange data with the previous transport.

### Documentation

- Clarified backend selection and hosting requirements, including Object Storage request costs. Added a guide to P2P diagnostic observations, logs, and transfer progress.

## 1.0.52

6th November, 2026

### Changed

- While LiveSync starts, the orb carries a percentage badge and the card names the phase in progress: opening the database, scanning the vault, syncing customisations, syncing hidden files, or finalising. The ring moves with it, breathes while the cost of a phase is unknown, and stops at 99 % until the plug-in is actually ready.
- The card's raw status text now sits behind a collapsible **Recent activity** block, so the category rows and actions stay readable.

### Internal

- Added a start-up progress store fed only by boundaries the fork can observe: the database-ready and application-ready events, the OfflineScanner's `Processing: x/y` log lines, and the ConfigSync and Hidden File Sync item loops. Within a run the reported percentage never decreases and never reaches 100 before readiness.

## 1.0.51

6th November, 2026

### Changed

- The status bubble is now the only status surface. The in-editor text overlay and the Obsidian status-bar item are gone, and their three settings are no longer shown.
- The orb is 36 px and uses only Obsidian theme colour variables.
- Expanding the card shows the headline and detail, progress, actions, six always-current category rows (Initialisation, Replication, Sync, Config sync, Storage, Warnings) with green, yellow, and red dots, and a scrollable raw live log of the newest eight lines.

### Internal

- The e2e runner uses the fork plugin id and migrates the plugin folder for upgrade scenarios.

## 1.0.50

6th November, 2026

### Fixed

- On mobile, the status orb keeps a minimum top offset below the safe area, so anchoring it to the active note cannot place it under the status bar or mobile header.

## 1.0.49

6th November, 2026

### Changed

- Replaced the plugin's notice cards with one always-on status orb in the top-right corner: initialising, ready, syncing, configuration sync, paused, offline, and error states each have their own colour and icon.
- The orb carries a continuously animated ring, a live progress arc during replication, and a small state dot; tapping it expands a compact card with the current headline, pull/push progress, queue counts, and the **Sync now**, **Log**, and **Settings** actions.
- Plugin notices (manual-sync explanations, debug-info confirmation, governor status) now appear inside that card instead of as separate toasts or cards.
- The card respects mobile safe areas, keyboard focus and Escape, and `prefers-reduced-motion`.

## 1.0.48

6th November, 2026

### Fixed

- Manual sync now explains why it did not start instead of failing silently: LiveSync still initialising, another sync already running, replication service not ready, no remote configured, rate limited, failed, partial, or cancelled.
- The `Sync now` command now uses the visible notice progress presentation instead of quiet mode.

## 1.0.47

6th November, 2026

This release gives the fork its own identity and adds the load-aware resource governor. It follows upstream 1.0.46.

### Fork identity

- Plugin ID `livesync-efficient`, name `Self-hosted LiveSync Efficient`, author `steimerbyte`.
- The distinct ID means a Community Plugins update of upstream `obsidian-livesync` cannot overwrite this fork.
- Existing vaults migrate by renaming `.obsidian/plugins/obsidian-livesync` to `.obsidian/plugins/livesync-efficient` and updating `community-plugins.json`. Keep the old `PLUGIN_ALL/obsidian-livesync` pause entries until the remote customisation documents have been reconciled.

### Performance

- Added a load-aware RAM/CPU governor with separate `user`, `interactive`, and `background` limits. Desktop defaults are 4/2/2, mobile 2/2/1; high pressure drops them to 1/1/0. Replication stays outside the governor so the SyncGuard contract is unchanged.
- Added a central read-size guard in `FileAccessObsidian`: 16 MiB on mobile, 64 MiB on desktop.
- Hidden File Sync now uses a bounded worker pool, avoids reading whole files just to obtain an mtime, and applies size guards before reads.
- Customisation Sync honours paused plugin groups by prefix (`PLUGIN_ALL/<name>`), not only individual files.
- Reduced conflict-processing concurrency and debounced the history slider; compacted the local PouchDB after `gcv3` and paginated HFS reads in 1,000-row batches.

### Notification and status surfaces

- The governor status command now renders a compact card instead of a plain multi-line notice.
- The debug-info confirmation and persistent reminders use short, structured copy with a real keyboard-operable button.
- The editor status overlay uses theme colours instead of blanket opacity and exposes warnings through `role="status"`.

### Upgrade

- Copy the release assets into `.obsidian/plugins/livesync-efficient/`, or install with BRAT from `steimerbyte/obsidian-livesync`.
- Back up `data.json`, `app.json`, `appearance.json`, and `community-plugins.json` before migrating an existing vault.

## 1.0.46

6th November, 2026

This is a fork release of Self-hosted LiveSync, maintained by steimerbyte. It follows upstream 1.0.45 without diverging from upstream behaviour, and adds bounds to the client hot paths which grew with Vault size and session length.

### Performance

#### Changed

- Long sessions hold less memory and use less CPU, both while idle and while scanning.
    - The on-editor log history is limited to the 200 most recent entries, and is collected only while **Show longer log inside the editor** is enabled.
    - On mobile, the editor status bar repaints at most four times per second. The desktop cadence is unchanged.
    - Hidden File Sync and Configuration Sync pause their periodic scans while the plug-in is suspended, and resume with it.
    - Hidden File Sync probes at most 10 hidden files at once, and reads the internal metadata range in pages of 1,000 documents instead of one response.
    - Deleting customisation sync data streams identifiers and deletes in batches of 100.
    - Unused-chunk collection releases its chunk lists before replication and compaction, and compacts the local database once afterwards.
    - Incoming replication results are coalesced per document, and the recovery snapshot is written at most once per second instead of every 50 ms.
    - Conflict checks run at most two at a time, and refreshes skip files which are neither active nor postponed.
    - Dragging the revision slider in Document History loads revisions once, 275 ms after the last movement, instead of on every movement.
    - The start-up integrity check yields to the interface every 128 documents and skips Metadata for deleted files.
    - Recognised same-change pairs are limited to the 4,096 most recently used paths.

- The plug-in bundle is smaller.
    - Compression runs two passes instead of one, which reduces `main.js` by 68,574 B (1.68 %). The status bar no longer paints a blurred backdrop, a greyscale filter, or a repeating animation.
## 1.0.45

5th November, 2026

Some of my recent replies have been sporting the Codex icon. Rest assured: I simply ask Codex to polish my English and discreetly intercept the occasional ill-judged remark before I post.

### New Feature

#### Synchronisation

- We can recognise equivalent composed and decomposed Unicode file names as the same file when synchronising through Object Storage or P2P. (#1309)
    - Select **Unicode NFC path identity** under **General Settings** → **File identity**. Supported by the CLI and Obsidian; physical file names and Chunk IDs remain unchanged.
    - To migrate a Legacy database, update every participating client, stop synchronisation and editing, and preserve a complete, backed-up authoritative Vault, unique edits, and required history. Resolve colliding names before Rebuild on the source and Fetch on the remaining devices. With P2P, Rebuild prepares only the source database; keep that device online for Fetch.
    - New CLI settings and Obsidian manual setup use NFC. Existing settings and older Setup URIs retain Legacy identity; initial CouchDB or Object Storage setup follows the remote's declared identity.
    - Object Storage remotes with existing Journals but no compatibility declaration also require Rebuild, even in Legacy mode.

### Fixed

#### Object Storage

- Journal receive failures now stop replication instead of silently passing over records which could not be decoded, processed, or saved. (#1318)
    - After correcting the cause, retry replication with the same local database to receive the failed Journal again.
    - If a Journal cannot be recovered and missing content or history is acceptable, use **Maintenance** → **Syncing** → **Skip stopped Journal and resume**. The confirmation identifies its exact key and failure stage. Only that Journal is skipped; the next failure still stops receipt.
    - Journals already passed over by an earlier version require **Reset journal received history** to be replayed. This re-reads Journals still available remotely, except those sent by this device, and cannot recreate missing remote Journals.

- A remote-only Rebuild resends the local database even when the Object Storage remote is already empty and this device retains its earlier transfer progress.

#### Synchronisation

- CouchDB synchronisation and Fetch no longer fail with decryption errors caused by stale encrypted responses in the Internal API cache after a Rebuild or plug-in restart. (#1234)
    - Reads use a cache query parameter based on the current start-up and Security Seed.
    - **Use headers only for HTTP cache control (compatibility)** under **Power users** → **CouchDB Connection Tweak** is disabled by default. Enable it only if the server or proxy rejects the additional query parameter; affected native caches may then reuse stale encrypted responses after Rebuild.

#### Conflict resolution

- Disabling or reloading the plug-in no longer causes a secondary error when pending work writes to the log. Late logs remain available in Obsidian's console.
    - Open conflict dialogues for ordinary files close immediately, and queued checks report cancellation.

#### Settings

- The English description of **Do not split chunks in the background** now correctly states that enabling the setting moves Chunk splitting to the UI thread. (#1313)

#### Translations

- The notice shown when a translation is available now displays the **Display Language** setting label correctly in English, French, Hebrew, Russian, and Simplified Chinese. Hebrew interface messages also display their referenced labels correctly. (#1298)

#### WebApp

- The experimental WebApp rejects unsupported NFC path identity before opening its database or processing Vault files, preserving the selected files and settings.
    - WebApp remains Legacy-only. Changing the setting does not migrate an NFC database.

### Improved

#### Translations

- More of the interface is available in Japanese, including dialogue buttons, Vault history, SyncGuard, inspection reports, and Fetch restart confirmations. Japanese setup and settings guides have also been refreshed. (#1317)

### CLI

#### New Feature

- We can resume Object Storage receipt after deliberately skipping one unrecoverable Journal with `journal-skip <journal-key>`.
    - Retry `sync` with `--debug` to inspect the stopped Journal key and failure stage. The command retries replication first and skips only the supplied Journal if it remains stopped.
    - Use this only when missing content or history is acceptable. The next Journal failure still stops receipt.

#### Fixed

- `fetch` and `rebuild` no longer replay pending file updates from the previous database at start-up. The old pending updates are discarded only after the local database reset succeeds.
- `fetch` and `daemon` can write received files to the Vault when `handleFilenameCaseSensitive` is enabled. The CLI detects whether the Vault filesystem distinguishes letter case. (#1319)
- NFC file lookups and directory scans report permission and I/O failures. Unreadable files are no longer treated as absent, and incomplete scans no longer count as successful.

### Miscellaneous

- Updated dependencies.

### Acknowledgements

Thank you for your contributions!

- @cwatanab, for improving Japanese translations and documentation, correcting translated labels, and correcting the Chunk splitting setting description (#1298, #1313, #1317).

## 1.0.44

1st November, 2026

Recently, I have been concentrating on maintenance and improvements to individual features. I began to wonder whether I had been focusing a little too closely on the details and could give more attention to the overall picture. That led me to a somewhat broader round of changes, including reworking parts of the architecture. Along the way, I was able to bring several implementations of the same concepts together, introduce shared abstractions, and tidy up the codebase a little.

Please let me know if any problems arise from these changes.

### Fixed

#### Synchronisation

- Files containing a raw unit separator (`U+001F`) are no longer truncated when received through S3-compatible Object Storage. (#1303)
    - Update every participating client to prevent further truncation. Updating alone does not repair copies already damaged.
    - Before recovery, preserve verified intact copies, unique unsynchronised edits, and any required history, then follow the [recovery procedure](docs/recovery.md#recover-files-truncated-during-object-storage-reception).
    - Rebuild and Fetch leave Hidden File Sync and Customisation Sync disabled. Initialise them deliberately after ordinary file recovery is complete.

- We can continue CouchDB synchronisation after rebuilding an encrypted remote when **Use Internal API** is enabled. (#1234)
    - Cached responses encrypted with the previous Security Seed no longer interfere with subsequent reads.

#### Conflict resolution

- A queued conflict check no longer gets stuck waiting for a response to an outdated comparison of the same file.

#### Hidden File Sync and Customisation Sync

- Newer local hidden files are no longer omitted when initialising Hidden File Sync with `Merge`.
- Refreshing the Customisation Sync catalogue no longer brings back outdated items from an earlier scan.

### Improved

#### Hidden File Sync

- We can review the latest hidden-file revisions when changes arrive during a manual JSON comparison.
    - The earlier comparison closes, and the latest revisions are checked again. If another device has resolved the conflict, the comparison closes without asking for another selection.

### Sunset

#### Recovery

- Recovery from old cleanup locks is now unified around the standard recovery dialogue, including on devices using the legacy IndexedDB adapter.
    - Use Fetch to reconstruct the local database from the remote, unlock the device when both databases are already aligned, or dismiss the dialogue.
    - These choices replace the legacy in-place `Cleanup` operation. Garbage Collection V3 remains available.
    - Before Fetch, preserve unsynchronised work and any required local history, as it replaces the local database.

### CLI

#### Fixed

- We can continue using the reconstructed database after CLI `fetch` or `rebuild`, avoiding the empty-database restart and file deletion reported in #1304.
    - Subsequent commands retain the selected database even without `--write-settings`. Interrupted reconstruction blocks ordinary synchronisation until recovery.
    - Older runtime state with no recorded owner requires explicit reconstruction from a verified source. Back up unique edits before choosing Fetch or Rebuild.

- The CLI mirror starts correctly on Windows when the Vault path is omitted and the database directory is also used as the Vault.

### Miscellaneous

- Installation and update downloads are smaller.
- Database initialisation handles encrypted change notifications more reliably. (Commonlib #191)

### Acknowledgements

Thank you for your contributions!

- @AdrianNicu, for improving decryption handling during database initialisation (Commonlib #191).

