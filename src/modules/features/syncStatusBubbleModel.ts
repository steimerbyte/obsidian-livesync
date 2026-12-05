import {
    STARTUP_PHASE_LABELS,
    STARTUP_PHASES,
    STARTUP_PHASE_WEIGHTS,
    STARTUP_STAGES,
    type StartupPhase,
    type StartupProgress,
} from "@/common/startupProgress";

export type SyncBubbleTone = "starting" | "ready" | "syncing" | "config" | "error" | "paused" | "offline";

/** Numeric start-up badge on the orb; only present while a start-up run is in progress. */
export type SyncBubbleStartup = {
    /** Rounded overall percentage, 0-99. */
    percent: number;
    completed: number;
    total: number;
};

export type SyncBubbleSnapshot = {
    ready: boolean;
    startup: StartupProgress;
    syncStatus: string;
    maxPullSeq: number;
    lastSyncPullSeq: number;
    maxPushSeq: number;
    lastSyncPushSeq: number;
    queueText?: string;
    configActive?: boolean;
    statusText?: string;
    warningText?: string;
    /** CouchDB replication phase; 'catch-up' marks the initial pull. */
    couchDBPhase?: string;
    /** Per-phase start-up state, copied from the progress store. */
    phaseStates?: StartupProgress["phaseStates"];
    /** Hidden File Sync handler is running. */
    hiddenFilesActive?: boolean;
};

export type SyncBubbleProgress = {
    /** 0..1 */
    fraction: number;
    /** The single line under the bar, already formatted. */
    label: string;
    /** 0..3 while starting up; undefined while synchronising. */
    stage?: 0 | 1 | 2 | 3;
};

export type SyncBubbleState = {
    tone: SyncBubbleTone;
    headline: string;
    /** Exactly one of sentence and progress is present. */
    sentence?: string;
    progress?: SyncBubbleProgress;
    icon: string;
    busy: boolean;
    startup?: SyncBubbleStartup;
};

export type SyncBubblePhaseState = "pending" | "active" | "done" | "idle" | "warning" | "error";

/** One row of the phase track: a start-up phase, or replication once ready. */
export type SyncBubblePhase = {
    key: string;
    label: string;
    state: SyncBubblePhaseState;
    detail: string;
};

const ACTIVE_STATUSES: Record<string, true> = {
    STARTED: true,
    CONNECTED: true,
    JOURNAL_SEND: true,
    JOURNAL_RECEIVE: true,
};
const COUNT_FORMAT = new Intl.NumberFormat("en-GB");

/** Row labels of the phase track; the start-up keys match {@link StartupPhase}. */
const PHASE_LABELS: Readonly<Record<StartupPhase | "replication", string>> = {
    database: "Database",
    scan: "Vault scan",
    customisations: "Customisations",
    "hidden-files": "Hidden files",
    finalising: "Finalising",
    replication: "Synchronisation",
};

const STAGE_PERCENTS: readonly number[] = STARTUP_STAGES.map((stage) =>
    stage.reduce((sum, phase) => sum + STARTUP_PHASE_WEIGHTS[phase], 0)
);

/**
 * Cumulative start-up weight after each stage, as fractions of the bar. The view draws one tick
 * per entry; there is no boundary after the final stage.
 */
export const STARTUP_STAGE_TICKS: readonly number[] = STAGE_PERCENTS.slice(0, -1).map(
    (_, index) => STAGE_PERCENTS.slice(0, index + 1).reduce((sum, percent) => sum + percent, 0) / 100
);

type StartupStage = NonNullable<SyncBubbleProgress["stage"]>;

function startupStage(phase: StartupPhase | null): StartupStage {
    if (phase === null) return 0;
    const index = STARTUP_STAGES.findIndex((stage) => stage.includes(phase));
    return (index < 0 ? 0 : index) as StartupStage;
}

function clampFraction(done: number, total: number): number | undefined {
    if (!Number.isFinite(total) || total <= 0) return undefined;
    if (!Number.isFinite(done)) return undefined;
    return Math.max(0, Math.min(1, done / total));
}

function compactText(text: string | undefined, maxLength = 180): string {
    if (!text) return "";
    const compact = text.replace(/\s+/g, " ").trim();
    return compact.length > maxLength ? `${compact.slice(0, maxLength - 1)}…` : compact;
}

function describeProgress(snapshot: SyncBubbleSnapshot): { text: string; fraction?: number } {
    const pull = clampFraction(snapshot.lastSyncPullSeq, snapshot.maxPullSeq);
    const push = clampFraction(snapshot.lastSyncPushSeq, snapshot.maxPushSeq);
    const parts: string[] = [];
    if (pull !== undefined) {
        parts.push(
            `↓ ${COUNT_FORMAT.format(Math.min(snapshot.lastSyncPullSeq, snapshot.maxPullSeq))}/${COUNT_FORMAT.format(snapshot.maxPullSeq)}`
        );
    }
    if (push !== undefined) {
        parts.push(
            `↑ ${COUNT_FORMAT.format(Math.min(snapshot.lastSyncPushSeq, snapshot.maxPushSeq))}/${COUNT_FORMAT.format(snapshot.maxPushSeq)}`
        );
    }
    const fraction = pull === undefined ? push : push === undefined ? pull : Math.min(pull, push);
    return { text: parts.join(" · "), fraction };
}

export function deriveSyncBubbleState(snapshot: SyncBubbleSnapshot): SyncBubbleState {
    const statusText = compactText(snapshot.statusText);

    if (!snapshot.ready) {
        const startup = snapshot.startup;
        if (startup?.active) {
            // The phase label and the percentage come straight from the start-up store; without a
            // running phase the database is still opening, which has no measurable fraction.
            const percent = startup.phase === null ? 0 : Math.max(0, Math.min(99, Math.round(startup.percent)));
            return {
                tone: "starting",
                headline: "Starting LiveSync",
                progress: {
                    fraction: percent / 100,
                    label: `${STARTUP_PHASE_LABELS[startup.phase ?? "database"]} · ${percent}%`,
                    stage: startupStage(startup.phase),
                },
                icon: "hourglass",
                busy: true,
                startup: { percent, completed: startup.completed, total: startup.total },
            };
        }
        return {
            tone: "starting",
            headline: "Starting LiveSync",
            sentence: "Initialising the plug-in and database…",
            icon: "hourglass",
            busy: true,
        };
    }

    if (snapshot.syncStatus === "ERRORED") {
        return {
            tone: "error",
            headline: "Sync error",
            sentence: statusText || "The last sync failed. Open the log for details.",
            icon: "alert-triangle",
            busy: false,
        };
    }

    if (snapshot.syncStatus === "PAUSED") {
        return {
            tone: "paused",
            headline: "Sync paused",
            sentence: statusText || "Replication is paused.",
            icon: "pause",
            busy: false,
        };
    }

    if (snapshot.configActive) {
        return {
            tone: "config",
            headline: "Synchronising settings",
            sentence: statusText || "Checking settings, themes, and plug-ins.",
            icon: "settings",
            busy: true,
        };
    }

    const catchingUp = snapshot.couchDBPhase === "catch-up";
    if (catchingUp || ACTIVE_STATUSES[snapshot.syncStatus]) {
        const { text, fraction } = describeProgress(snapshot);
        // A journal transfer keeps its own headline even during the initial catch-up pull.
        const headline =
            snapshot.syncStatus === "JOURNAL_SEND"
                ? "Sending changes"
                : snapshot.syncStatus === "JOURNAL_RECEIVE"
                  ? "Receiving changes"
                  : catchingUp
                    ? "Catching up with the remote"
                    : snapshot.syncStatus === "STARTED"
                      ? "Preparing sync"
                      : "Synchronising";
        const base = { tone: "syncing" as const, headline, icon: "refresh-cw", busy: true };
        // A standing zero-width bar reads as a stall, so the bar only appears once a fraction exists.
        return fraction === undefined
            ? { ...base, sentence: "Connecting to the remote database…" }
            : { ...base, progress: { fraction, label: text } };
    }

    if (snapshot.syncStatus === "NOT_CONNECTED") {
        return {
            tone: "offline",
            headline: "Offline",
            sentence: statusText || "No connection to the remote database.",
            icon: "cloud-off",
            busy: false,
        };
    }

    return {
        tone: "ready",
        headline: "Ready",
        sentence: "Watching for changes.",
        icon: "check",
        busy: false,
    };
}

/** The live lines under the state, which change without changing the tone. */
export function deriveSyncBubbleNotes(snapshot: SyncBubbleSnapshot): { banner: string; backlog: string } {
    return {
        banner: snapshot.warningText ?? "",
        backlog: snapshot.queueText ? `Backlog · ${snapshot.queueText}` : "",
    };
}

function startupPhaseState(key: StartupPhase, snapshot: SyncBubbleSnapshot): SyncBubblePhaseState {
    if (!snapshot.ready) {
        if (snapshot.phaseStates?.[key]?.done) return "done";
        return snapshot.startup.phase === key ? "active" : "pending";
    }
    if (key === "customisations") return snapshot.configActive ? "active" : "idle";
    if (key === "hidden-files") return snapshot.hiddenFilesActive ? "active" : "idle";
    return "done";
}

function startupPhaseDetail(key: StartupPhase, state: SyncBubblePhaseState, snapshot: SyncBubbleSnapshot): string {
    if (state === "idle") return "Watching";
    if (state !== "active") return "";
    if (snapshot.ready) return "Syncing";
    const progress = snapshot.phaseStates?.[key];
    return progress && progress.total > 0
        ? `${COUNT_FORMAT.format(progress.completed)} / ${COUNT_FORMAT.format(progress.total)}`
        : "Running";
}

function replicationPhase(snapshot: SyncBubbleSnapshot): Pick<SyncBubblePhase, "state" | "detail"> {
    if (!snapshot.ready) return { state: "pending", detail: "" };
    const status = snapshot.syncStatus;
    if (status === "ERRORED") return { state: "error", detail: "Failed" };
    if (status === "NOT_CONNECTED") return { state: "warning", detail: "Offline" };
    if (status === "PAUSED") return { state: "idle", detail: "Paused" };
    if (status === "JOURNAL_SEND") return { state: "active", detail: "Sending" };
    if (status === "JOURNAL_RECEIVE") return { state: "active", detail: "Receiving" };
    // A journal transfer keeps precedence over the initial catch-up pull, as the headline does.
    if (snapshot.couchDBPhase === "catch-up") return { state: "active", detail: "Catching up" };
    if (status === "STARTED") return { state: "active", detail: "Preparing" };
    if (ACTIVE_STATUSES[status]) return { state: "active", detail: "Synchronising" };
    return { state: "idle", detail: "Watching for changes" };
}

/** The six ordered rows of the phase track: the five start-up phases, then replication. */
export function deriveSyncBubblePhases(snapshot: SyncBubbleSnapshot): SyncBubblePhase[] {
    const phases: SyncBubblePhase[] = [];
    for (const key of STARTUP_PHASES) {
        const state = startupPhaseState(key, snapshot);
        phases.push({ key, label: PHASE_LABELS[key], state, detail: startupPhaseDetail(key, state, snapshot) });
    }
    phases.push({ key: "replication", label: PHASE_LABELS.replication, ...replicationPhase(snapshot) });
    return phases;
}
