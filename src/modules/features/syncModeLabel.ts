import type { ObsidianLiveSyncSettings } from "@vrtmrz/livesync-commonlib/settings";
import { REMOTE_COUCHDB, REMOTE_MINIO } from "@vrtmrz/livesync-commonlib/compat/common/models/setting.const";
import { $msg } from "@/common/translation";
import type { StatusBarPart } from "./ReplicationStatusLabel.ts";
import {
    SYNC_MODE_LIVESYNC_ICON,
    SYNC_MODE_MANUAL_ONLY_ICON,
    SYNC_MODE_ON_EVENTS_ICON,
    SYNC_MODE_PERIODIC_ICON,
} from "./statusIcons.ts";

type SyncModeSettings = Pick<
    ObsidianLiveSyncSettings,
    | "isConfigured"
    | "remoteType"
    | "liveSync"
    | "periodicReplication"
    | "syncOnSave"
    | "syncOnEditorSave"
    | "syncOnStart"
    | "syncOnFileOpen"
    | "syncAfterMerge"
>;

export function projectSyncModeLabel(settings: Readonly<SyncModeSettings>): StatusBarPart | undefined {
    if (!settings.isConfigured || (settings.remoteType !== REMOTE_COUCHDB && settings.remoteType !== REMOTE_MINIO)) {
        return undefined;
    }

    const icons: string[] = [];
    const modes: string[] = [];
    if (settings.liveSync) {
        icons.push(SYNC_MODE_LIVESYNC_ICON);
        modes.push($msg("obsidianLiveSyncSettingTab.optionLiveSync"));
    }
    if (settings.periodicReplication) {
        icons.push(SYNC_MODE_PERIODIC_ICON);
        modes.push($msg("moduleLog.syncMode.periodic"));
    }
    if (
        settings.syncOnSave ||
        settings.syncOnEditorSave ||
        settings.syncOnStart ||
        settings.syncOnFileOpen ||
        settings.syncAfterMerge
    ) {
        icons.push(SYNC_MODE_ON_EVENTS_ICON);
        modes.push($msg("obsidianLiveSyncSettingTab.optionOnEvents"));
    }

    return {
        key: "sync-mode",
        text: icons.length === 0 ? SYNC_MODE_MANUAL_ONLY_ICON : icons.join(" "),
        title:
            modes.length === 0
                ? $msg("moduleLog.syncMode.manual")
                : $msg("moduleLog.syncMode.configured", { modes: modes.join(", ") }),
    };
}
