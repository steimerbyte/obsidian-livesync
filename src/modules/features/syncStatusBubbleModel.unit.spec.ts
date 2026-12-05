import { describe, expect, it } from "vitest";

import {
    STARTUP_PHASE_LABELS,
    STARTUP_PHASES,
    type StartupPhase,
    type StartupProgress,
} from "@/common/startupProgress";

import {
    deriveSyncBubbleNotes,
    deriveSyncBubblePhases,
    deriveSyncBubbleState,
    STARTUP_STAGE_TICKS,
    type SyncBubblePhaseState,
    type SyncBubbleSnapshot,
    type SyncBubbleTone,
} from "./syncStatusBubbleModel.ts";

type PhaseStates = StartupProgress["phaseStates"];

/** A full phase-state record, so fixtures only name the phases they care about. */
function phaseStates(overrides: Partial<Record<StartupPhase, Partial<PhaseStates[StartupPhase]>>> = {}): PhaseStates {
    const states = {} as PhaseStates;
    for (const phase of STARTUP_PHASES) states[phase] = { done: false, completed: 0, total: 0, ...overrides[phase] };
    return states;
}

const IDLE_STARTUP: StartupProgress = {
    percent: 0,
    active: false,
    phase: null,
    label: "",
    completed: 0,
    total: 0,
    phaseStates: phaseStates(),
};

function snapshot(overrides: Partial<SyncBubbleSnapshot> = {}): SyncBubbleSnapshot {
    return {
        ready: true,
        startup: IDLE_STARTUP,
        syncStatus: "COMPLETED",
        maxPullSeq: 0,
        lastSyncPullSeq: 0,
        maxPushSeq: 0,
        lastSyncPushSeq: 0,
        ...overrides,
    };
}

describe("deriveSyncBubbleState", () => {
    it("reports initialisation while the app is not ready", () => {
        const state = deriveSyncBubbleState(snapshot({ ready: false }));

        expect(state.tone).toBe("starting");
        expect(state.busy).toBe(true);
        expect(state.headline).toBe("Starting LiveSync");
        expect(state.progress).toBeUndefined();
        expect(state.sentence).toBe("Initialising the plug-in and database…");
    });

    it("reports an error and keeps the latest status text", () => {
        const state = deriveSyncBubbleState(
            snapshot({ syncStatus: "ERRORED", statusText: "Failed to connect to the remote database" })
        );

        expect(state.tone).toBe("error");
        expect(state.sentence).toBe("Failed to connect to the remote database");
        expect(state.icon).toBe("alert-triangle");
        expect(state.progress).toBeUndefined();
    });

    it("falls back to the generic error sentence", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "ERRORED", statusText: "   " }));

        expect(state.sentence).toBe("The last sync failed. Open the log for details.");
    });

    it("reports paused replication", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "PAUSED" }));

        expect(state.tone).toBe("paused");
        expect(state.headline).toBe("Sync paused");
        expect(state.progress).toBeUndefined();
        expect(state.sentence).toBe("Replication is paused.");
    });

    it("keeps the latest status text while paused", () => {
        const state = deriveSyncBubbleState(
            snapshot({ syncStatus: "PAUSED", statusText: "Compatibility review pending" })
        );

        expect(state.sentence).toBe("Compatibility review pending");
    });

    it("reports an active customisation sync", () => {
        const state = deriveSyncBubbleState(snapshot({ configActive: true }));

        expect(state.tone).toBe("config");
        expect(state.headline).toBe("Synchronising settings");
        expect(state.busy).toBe(true);
        expect(state.sentence).toBe("Checking settings, themes, and plug-ins.");
    });

    it("keeps the latest status text during a customisation sync", () => {
        const state = deriveSyncBubbleState(snapshot({ configActive: true, statusText: "Scanning customizations..." }));

        expect(state.sentence).toBe("Scanning customizations...");
    });

    it("reports replication progress from both directions", () => {
        const state = deriveSyncBubbleState(
            snapshot({
                syncStatus: "CONNECTED",
                maxPullSeq: 1000,
                lastSyncPullSeq: 420,
                maxPushSeq: 2000,
                lastSyncPushSeq: 1000,
                queueText: "📥 3",
            })
        );

        expect(state.tone).toBe("syncing");
        expect(state.headline).toBe("Synchronising");
        expect(state.sentence).toBeUndefined();
        expect(state.progress?.label).toBe("↓ 420/1,000 · ↑ 1,000/2,000");
        expect(state.progress?.fraction).toBeCloseTo(0.42);
        expect(state.progress?.stage).toBeUndefined();
    });

    it("falls back to the only direction that reports progress", () => {
        const state = deriveSyncBubbleState(
            snapshot({ syncStatus: "JOURNAL_RECEIVE", maxPushSeq: 200, lastSyncPushSeq: 50 })
        );

        expect(state.headline).toBe("Receiving changes");
        expect(state.progress?.label).toBe("↑ 50/200");
        expect(state.progress?.fraction).toBeCloseTo(0.25);
    });

    it("leaves the bar away while a running sync has no sequence totals", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "STARTED" }));

        expect(state.headline).toBe("Preparing sync");
        expect(state.sentence).toBe("Connecting to the remote database…");
        expect(state.progress).toBeUndefined();
    });

    it("leaves the bar away while a catch-up has no sequence totals", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "CONNECTED", couchDBPhase: "catch-up" }));

        expect(state.headline).toBe("Catching up with the remote");
        expect(state.sentence).toBe("Connecting to the remote database…");
        expect(state.progress).toBeUndefined();
    });

    it("reports catching up with the remote", () => {
        const state = deriveSyncBubbleState(
            snapshot({
                syncStatus: "CONNECTED",
                couchDBPhase: "catch-up",
                maxPullSeq: 1000,
                lastSyncPullSeq: 420,
                maxPushSeq: 2000,
                lastSyncPushSeq: 1000,
            })
        );

        expect(state.tone).toBe("syncing");
        expect(state.headline).toBe("Catching up with the remote");
        expect(state.progress?.label).toBe("↓ 420/1,000 · ↑ 1,000/2,000");
        expect(state.progress?.fraction).toBeCloseTo(0.42);
    });

    it("keeps the journal headline during a catch-up pull", () => {
        const state = deriveSyncBubbleState(
            snapshot({ syncStatus: "JOURNAL_SEND", couchDBPhase: "catch-up", maxPushSeq: 10, lastSyncPushSeq: 4 })
        );

        expect(state.headline).toBe("Sending changes");
        expect(state.progress?.label).toBe("↑ 4/10");
    });

    it("reports offline while the remote is unreachable", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "NOT_CONNECTED" }));

        expect(state.tone).toBe("offline");
        expect(state.icon).toBe("cloud-off");
        expect(state.sentence).toBe("No connection to the remote database.");
    });

    it("keeps the latest status text while offline", () => {
        const state = deriveSyncBubbleState(
            snapshot({ syncStatus: "NOT_CONNECTED", statusText: "Remote unreachable" })
        );

        expect(state.sentence).toBe("Remote unreachable");
    });

    it("reports ready when replication is completed", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "COMPLETED", queueText: "📄 2" }));

        expect(state.tone).toBe("ready");
        expect(state.headline).toBe("Ready");
        expect(state.busy).toBe(false);
        expect(state.sentence).toBe("Watching for changes.");
    });

    it("reports the running start-up phase and percentage", () => {
        const state = deriveSyncBubbleState(
            snapshot({
                ready: false,
                startup: {
                    percent: 38,
                    active: true,
                    phase: "customisations",
                    label: "Syncing customisations",
                    completed: 1575,
                    total: 4934,
                    phaseStates: phaseStates({ customisations: { completed: 1575, total: 4934 } }),
                },
            })
        );

        expect(state.tone).toBe("starting");
        expect(state.headline).toBe("Starting LiveSync");
        expect(state.sentence).toBeUndefined();
        expect(state.progress?.label).toBe(`${STARTUP_PHASE_LABELS.customisations} · 38%`);
        expect(state.progress?.fraction).toBeCloseTo(0.38);
        expect(state.progress?.stage).toBe(2);
        expect(state.startup).toEqual({ percent: 38, completed: 1575, total: 4934 });
    });

    it("places every start-up phase in its stage", () => {
        const stages: Record<StartupPhase, 0 | 1 | 2 | 3> = {
            database: 0,
            scan: 1,
            customisations: 2,
            "hidden-files": 2,
            finalising: 3,
        };

        for (const [phase, stage] of Object.entries(stages) as [StartupPhase, 0 | 1 | 2 | 3][]) {
            const state = deriveSyncBubbleState(
                snapshot({
                    ready: false,
                    startup: {
                        percent: 40,
                        active: true,
                        phase,
                        label: STARTUP_PHASE_LABELS[phase],
                        completed: 1,
                        total: 2,
                        phaseStates: phaseStates(),
                    },
                })
            );

            expect(state.progress?.stage, phase).toBe(stage);
        }
    });

    it("publishes the stage boundaries as tick positions", () => {
        expect(STARTUP_STAGE_TICKS).toEqual([0.05, 0.15, 0.9]);
    });

    it("opens on the database phase before any phase reports", () => {
        const state = deriveSyncBubbleState(snapshot({ ready: false, startup: { ...IDLE_STARTUP, active: true } }));

        expect(state.progress?.label).toBe("Opening database · 0%");
        expect(state.progress?.fraction).toBe(0);
        expect(state.progress?.stage).toBe(0);
        expect(state.startup).toEqual({ percent: 0, completed: 0, total: 0 });
    });

    it("ignores start-up progress once the plugin is ready", () => {
        const state = deriveSyncBubbleState(
            snapshot({
                ready: true,
                startup: {
                    percent: 42,
                    active: true,
                    phase: "scan",
                    label: "Scanning vault",
                    completed: 10,
                    total: 100,
                    phaseStates: phaseStates(),
                },
            })
        );

        expect(state.tone).toBe("ready");
        expect(state.startup).toBeUndefined();
        expect(state.progress).toBeUndefined();
        expect(state.sentence).toBe("Watching for changes.");
    });

    it("does not carry the completed start-up percentage into the ready state", () => {
        const state = deriveSyncBubbleState(snapshot({ ready: true, startup: { ...IDLE_STARTUP, percent: 100 } }));

        expect(state.tone).toBe("ready");
        expect(state.startup).toBeUndefined();
        expect(state.sentence).not.toContain("100%");
    });

    it("keeps errors above a stale configuration-sync flag", () => {
        const state = deriveSyncBubbleState(snapshot({ syncStatus: "ERRORED", configActive: true }));

        expect(state.tone).toBe("error");
        expect(state.sentence).toBe("The last sync failed. Open the log for details.");
    });

    it("keeps the sentence and the progress exclusive in every tone", () => {
        const cases: [SyncBubbleSnapshot, SyncBubbleTone][] = [
            [snapshot({ ready: false }), "starting"],
            [
                snapshot({
                    ready: false,
                    startup: {
                        ...IDLE_STARTUP,
                        active: true,
                        percent: 38,
                        phase: "customisations",
                        label: STARTUP_PHASE_LABELS.customisations,
                    },
                }),
                "starting",
            ],
            [snapshot({ syncStatus: "STARTED" }), "syncing"],
            [snapshot({ syncStatus: "CONNECTED", couchDBPhase: "catch-up" }), "syncing"],
            [snapshot({ syncStatus: "CONNECTED", maxPullSeq: 100, lastSyncPullSeq: 40 }), "syncing"],
            [snapshot({ syncStatus: "COMPLETED" }), "ready"],
            [snapshot({ configActive: true }), "config"],
            [snapshot({ syncStatus: "PAUSED" }), "paused"],
            [snapshot({ syncStatus: "NOT_CONNECTED" }), "offline"],
            [snapshot({ syncStatus: "ERRORED" }), "error"],
        ];

        for (const [input, tone] of cases) {
            const state = deriveSyncBubbleState(input);
            expect(state.tone, tone).toBe(tone);
            const exclusive =
                state.sentence === undefined ? state.progress !== undefined : state.progress === undefined;
            expect(exclusive, tone).toBe(true);
        }
    });

    it("keeps the status text out of the start-up, syncing, and ready sentences", () => {
        const statusText = "Handshake failed";

        const inputs = [
            snapshot({ statusText }),
            snapshot({ ready: false, statusText }),
            snapshot({ syncStatus: "STARTED", statusText }),
        ];
        for (const input of inputs) {
            const state = deriveSyncBubbleState(input);
            expect(state.sentence ?? state.progress?.label ?? "", statusText).not.toContain(statusText);
        }
    });
});

describe("deriveSyncBubbleNotes", () => {
    it("returns empty lines when there is nothing to report", () => {
        expect(deriveSyncBubbleNotes(snapshot())).toEqual({ banner: "", backlog: "" });
    });

    it("passes the warning text through as the banner", () => {
        const notes = deriveSyncBubbleNotes(snapshot({ warningText: "Chunks were not synchronised" }));

        expect(notes.banner).toBe("Chunks were not synchronised");
    });

    it("labels the queue text as the backlog in every tone", () => {
        expect(deriveSyncBubbleNotes(snapshot({ syncStatus: "COMPLETED", queueText: "📄 2" })).backlog).toBe(
            "Backlog · 📄 2"
        );
        expect(
            deriveSyncBubbleNotes(
                snapshot({ syncStatus: "CONNECTED", maxPullSeq: 10, lastSyncPullSeq: 4, queueText: "📥 3" })
            ).backlog
        ).toBe("Backlog · 📥 3");
    });
});

describe("deriveSyncBubblePhases", () => {
    it("lists the six phases in contract order", () => {
        const rows = deriveSyncBubblePhases(snapshot()).map(({ key, label }) => [key, label]);

        expect(rows).toEqual([
            ["database", "Database"],
            ["scan", "Vault scan"],
            ["customisations", "Customisations"],
            ["hidden-files", "Hidden files"],
            ["finalising", "Finalising"],
            ["replication", "Synchronisation"],
        ]);
    });

    it("marks the reported running phase active and reports when its total is unknown", () => {
        for (const phase of STARTUP_PHASES) {
            const phases = deriveSyncBubblePhases(
                snapshot({ ready: false, startup: { ...IDLE_STARTUP, active: true, phase } })
            );

            expect(phases[STARTUP_PHASES.indexOf(phase)], phase).toMatchObject({ state: "active", detail: "Running" });
        }
    });

    it("marks a start-up phase done only when the run reports it", () => {
        for (const phase of STARTUP_PHASES) {
            const phases = deriveSyncBubblePhases(
                snapshot({ ready: false, phaseStates: phaseStates({ [phase]: { done: true } }) })
            );

            expect(
                phases.slice(0, 5).map(({ state }) => state),
                phase
            ).toEqual(STARTUP_PHASES.map((key) => (key === phase ? "done" : "pending")));
        }
    });

    it("formats the counts of the active start-up phase", () => {
        const phases = deriveSyncBubblePhases(
            snapshot({
                ready: false,
                startup: { ...IDLE_STARTUP, active: true, phase: "customisations" },
                phaseStates: phaseStates({
                    database: { done: true },
                    scan: { done: true, completed: 120, total: 120 },
                    customisations: { completed: 1575, total: 4934 },
                }),
            })
        );

        expect(phases.slice(0, 5).map(({ state }) => state)).toEqual(["done", "done", "active", "pending", "pending"]);
        expect(phases[2].detail).toBe("1,575 / 4,934");
        expect(phases[0].detail).toBe("");
        expect(phases[1].detail).toBe("");
    });

    it("resolves every start-up phase once ready", () => {
        const phases = deriveSyncBubblePhases(snapshot());

        expect(phases.slice(0, 5).map(({ state }) => state)).toEqual(["done", "done", "idle", "idle", "done"]);
        expect(phases[0].detail).toBe("");
        expect(phases[1].detail).toBe("");
        expect(phases[4].detail).toBe("");
    });

    it("shows live customisation and hidden-file activity", () => {
        const active = deriveSyncBubblePhases(snapshot({ configActive: true, hiddenFilesActive: true }));
        expect(active[2]).toMatchObject({ state: "active", detail: "Syncing" });
        expect(active[3]).toMatchObject({ state: "active", detail: "Syncing" });

        const idle = deriveSyncBubblePhases(snapshot());
        expect(idle[2]).toMatchObject({ state: "idle", detail: "Watching" });
        expect(idle[3]).toMatchObject({ state: "idle", detail: "Watching" });
    });

    it("reports each replication state", () => {
        const cases: [string, SyncBubblePhaseState, string][] = [
            ["ERRORED", "error", "Failed"],
            ["NOT_CONNECTED", "warning", "Offline"],
            ["PAUSED", "idle", "Paused"],
            ["JOURNAL_SEND", "active", "Sending"],
            ["JOURNAL_RECEIVE", "active", "Receiving"],
            ["STARTED", "active", "Preparing"],
            ["CONNECTED", "active", "Synchronising"],
            ["COMPLETED", "idle", "Watching for changes"],
        ];

        for (const [syncStatus, state, detail] of cases) {
            expect(deriveSyncBubblePhases(snapshot({ syncStatus }))[5], syncStatus).toMatchObject({ state, detail });
        }
    });

    it("reports replication pending until ready", () => {
        expect(deriveSyncBubblePhases(snapshot({ ready: false }))[5]).toMatchObject({ state: "pending", detail: "" });
    });

    it("lets a catch-up beat a generic active status but not a journal transfer", () => {
        const catchUp = deriveSyncBubblePhases(snapshot({ syncStatus: "CONNECTED", couchDBPhase: "catch-up" }))[5];
        expect(catchUp).toMatchObject({ state: "active", detail: "Catching up" });

        const journal = deriveSyncBubblePhases(snapshot({ syncStatus: "JOURNAL_SEND", couchDBPhase: "catch-up" }))[5];
        expect(journal).toMatchObject({ state: "active", detail: "Sending" });
    });
});
