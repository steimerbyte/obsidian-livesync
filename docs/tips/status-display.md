# Synchronisation status

LiveSync reports synchronisation status in the status card at the top-right of the active note. The card shows the current state, a progress bar when work is under way, any warning or backlog, a phase track of the start-up and synchronisation phases, and a collapsible record of recent activity. The following sections explain the indicators it reports.

## Status indicators

-   Activity Indicator
    -   📲 A finite remote operation is in progress
    -   🌐N Approximate remote requests currently in progress
-   Status
    -   ⚓ No transfer is in progress: before the first connection and between completed replication runs
    -   ⏹ The replication session is closed
    -   ⛵ Starting synchronisation
    -   ⏩ Comparing CouchDB change history, including entries already held locally
    -   💤 Waiting for changes, or an idle P2P peer
    -   ⚡ Synchronisation in progress
    -   📦↑ / 📦↓ Object Storage journal packages being sent / received
    -   ⚠ An error occurred
    -   🪢N Number of files with unresolved conflicts
-   Outgoing changes (after the mode badge)
    -   🛏️ Changes have not been verified against the destination yet
    -   📤 Changes are waiting to be sent, or local file work is pending
    -   ☕ Changes are confirmed as sent
    -   💭 The check cannot establish whether all changes were sent
-   Statistical Indicators
     -   ↑ Database document revisions sent
     -   ↓ Database document revisions received
-   Progress Indicators
     -   📥 Unprocessed transferred items
     -   📄 Working database operation
     -   💾 Working write storage processes
     -   ⏳ Working read storage processes
     -   🛫 Pending read storage processes
     -   📬 Batched read storage processes
     -   ⚙️ Working or pending storage processes for hidden files
     -   🛄 Pending initial on-demand chunk requests
     -   🔁 Pending chunk retries, including retry delays
     -   🔌 Working customisation items (configuration, snippets, and plug-ins)

For CouchDB and P2P, numbers in parentheses show the remaining sequence distance to the source's sequence at the start of that replication direction. The value counts down to `(0)` when the position reaches or passes that boundary. The parentheses are omitted when the position has not been reported. For P2P, the number after `↑` or `↓` is the transferred document revision count; `‒` means that count has not been reported, while `0` is a measured zero. For example, an active peer at sequence 800 of 900 with two sent revisions shows `⚡ peer-a ↑ 2 (100)`. The P2P peer name identifies the other device.

To prevent file and database corruption, please avoid closing Obsidian until all progress indicators have disappeared as much as possible (although the plug-in will attempt to resume if interrupted). This is especially important if you have deleted or renamed files.

## Configured automatic synchronisation

The card head shows the configured automatic synchronisation for a CouchDB or S3-compatible Object Storage remote as a badge, after the 'Self-hosted LiveSync' brand:

| Symbol | Configured triggers |
| --- | --- |
| 🔗 | LiveSync mode |
| ⏰ | Periodic synchronisation |
| ✨ | At least one event trigger: file save, editor save, start-up, file open, or file merge |
| 🛎 | Manual synchronisation only; all ordinary automatic triggers are disabled |

Enabled groups appear together: `⏰ ✨` means periodic and event synchronisation are configured. The badge describes the settings, while the status items describe current replication activity. The badge sits in the card head, after the brand, and its tooltip names the configured modes, for example 'Configured automatic synchronisation: LiveSync, Periodic, On events.', or 'Manual synchronisation only. Automatic synchronisation is disabled.' when no automatic trigger is enabled. The raw status line in 'Recent activity' repeats those indicators before the current activity, for example `💤 ↑ 0 ↓ 0` for a waiting status and directional totals. A configured mode does not establish that the device is connected or that file and database reflection is enabled. Unconfigured Vaults and P2P main remotes do not show this badge; P2P uses its own connection and automatic synchronisation settings.

Fetch and Rebuild deliberately disable automatic synchronisation. Completion does not restore the previous mode, so the badge then shows 🛎. A completed operation can still leave conflicts to review. Please review the resulting Vault and any conflicts before choosing the intended triggers under **Sync Settings** → **Synchronization Method**.

## CouchDB comparison count

When CouchDB change history is being compared, directional counts can appear before any new documents arrive, for example `⏩ (⏩↑ 1200) (⏩↓ 84) ↑ 0 ↓ 0`. The `⏩↑` count is for the push direction, and `⏩↓` is for the pull direction. Each counts candidate changes-feed entries compared during the current replication attempt, including entries which do not need to be transferred and repeated entries on retries. They are feed-entry counts, not counts of Vault files which need to be transferred.

Each directional count has its own display timer. A positive count remains visible for three seconds after its last change, then clears; a count which reaches zero clears immediately. A change in one direction does not extend the other direction's timer. The ⏩ status icon follows comparison activity independently of these timers.

## Status card contents

The state line shows the current state as a headline, followed by a single line of detail. The headline names the state, for example 'Starting LiveSync', 'Preparing sync', 'Sending changes', 'Receiving changes', 'Catching up with the remote', 'Synchronising', 'Synchronising settings', 'Ready', 'Sync paused', 'Offline', or 'Sync error'.

The detail line is either a sentence, such as 'Watching for changes.' or 'No connection to the remote database.', or the progress block described below. It never shows both. Before a start-up run begins, the detail line reads 'Initialising the plug-in and database…'.

-   **Progress block** — While a start-up run is active, or while synchronisation is transferring changes, the card shows the progress label and a bar. During start-up, the label names the running stage and the overall percentage, for example 'Syncing customisations · 38%'. While synchronising, it shows the directional counts, for example '↓ 420/1,000 · ↑ 50/200', or 'Connecting to the remote database…' until counts are available. The bar tracks the smaller available directional fraction.
-   **Start-up ticks** — During start-up, the bar carries tick marks at 5 %, 15 %, and 90 %, which mark the boundaries between the start-up stages.
-   **Warning banner** — A yellow banner appears below the state line while a warning is present, and shows the warning text.
-   **Backlog line** — When queues still hold items, a 'Backlog' line lists them with their counts, for example 'Backlog · 📥 3 📄 2'. It reports only queue counts above zero: unprocessed transferred items, database and storage work, initial and retried chunk requests, customisation items, hidden files, and conflicts. Network, sync, and directional items are not included.
-   **Recent activity** — Below the actions, a collapsible 'Recent activity' section shows the current status text followed by the newest eight log lines, newest first, and scrolls within the card.

## Phase track

Below the backlog line, the card lists, in order, the six phases of a start-up run and the synchronisation which follows it, each with a dot and a short status:

-   **Database** — opening the local database.
-   **Vault scan** — scanning the Vault for files to track.
-   **Customisations** — applying settings, snippets, and plug-ins.
-   **Hidden files** — synchronising hidden files.
-   **Finalising** — committing pending file events and marking the plug-in ready.
-   **Synchronisation** — replicating with the remote.

Each row is in one of six states:

-   **pending** — the phase has not started.
-   **active** — the phase is running.
-   **done** — the start-up phase has finished.
-   **idle** — nothing is in progress, such as while synchronisation is paused or watching for changes.
-   **needs attention** — the phase has not failed but cannot work, for example because the remote is offline.
-   **failed** — the phase failed.

The dot shows the state, and the status text shows the live detail where there is one: an active start-up phase reads its item counts, for example '1,575 / 4,934', or 'Running' while the count is unknown. A row without a live detail falls back to its state word, so a pending or done start-up phase reads 'pending' or 'done'.

Once start-up has completed, 'Database', 'Vault scan', and 'Finalising' stay done, while 'Customisations' and 'Hidden files' keep reporting live activity: an active row reads 'Syncing', and an idle row reads 'Watching'. The 'Synchronisation' row reads 'Catching up', 'Sending', 'Receiving', 'Preparing', 'Synchronising', 'Watching for changes', 'Paused', 'Offline', or 'Failed'.

The track animates while the card is open: a highlight travels down the connector between the rows, the active dot carries a spinning arc and a pulsing halo, and an idle dot breathes. All of it stops when the card is closed, and it is disabled when the system asks for reduced motion.

## Customising the bubble

The bubble and its elements are styled in `styles.css`. Snippets can target `lsb-bar` and `lsb-bar-fill` for the progress bar, `lsb-bar-tick` for the start-up tick marks, `lsb-banner` for the warning banner, and `lsb-backlog` for the backlog line. Older releases also drew individual `livesync-stat-*` spans in an editor overlay and in the Obsidian status bar; both are gone, so CSS snippets which targeted those classes no longer match anything.

See the [documentation index](../README.md) for setup and troubleshooting guides.
