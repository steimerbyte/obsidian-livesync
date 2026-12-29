import { Platform, setIcon, type App } from "@/deps.ts";
import { openObsidianSettings } from "@/modules/coreObsidian/UI/obsidianSettings.ts";
import { startupProgress } from "@/common/startupProgress.ts";
import { requestUserInitiatedReplication } from "@/serviceFeatures/manualReplication.ts";
import type { LiveSyncCore } from "@/main.ts";
import { ModuleLog } from "./ModuleLog.ts";
import {
    deriveSyncBubbleNotes,
    deriveSyncBubblePhases,
    deriveSyncBubbleState,
    STARTUP_STAGE_TICKS,
    type SyncBubblePhase,
    type SyncBubblePhaseState,
    type SyncBubbleSnapshot,
    type SyncBubbleState,
    type SyncBubbleTone,
} from "./syncStatusBubbleModel.ts";

const TONE_CLASSES: SyncBubbleTone[] = ["starting", "ready", "syncing", "config", "error", "paused", "offline"];

/** Spoken and visible words for each phase state; the row's colour is never the only signal. */
const PHASE_STATE_WORDS: Record<SyncBubblePhaseState, string> = {
    pending: "pending",
    active: "active",
    done: "done",
    idle: "idle",
    warning: "needs attention",
    error: "failed",
};

const QUEUE_PART_KEYS: Record<string, true> = {
    "file-processing": true,
    "file-pending": true,
    "file-batched": true,
    "queue-replication": true,
    "queue-database": true,
    "queue-storage": true,
    "queue-chunk-initial": true,
    "queue-chunk-retrying": true,
    "queue-plugin-scan": true,
    "queue-hidden-files": true,
    "queue-conflicts": true,
    conflicts: true,
};

const LOG_LINE_LIMIT = 8;

type BubbleMessage = {
    title: string;
    body: string;
    /** Epoch milliseconds; 0 keeps the message until the card is dismissed. */
    until: number;
};

type NoticeCapableAPI = {
    setNoticeHandler?: (handler: ((message: string, duration?: number) => void) | null) => void;
};

/**
 * Always-on status surface in the top-right corner. The orb reports the live state;
 * tapping expands it into the status, detail, and the actions that used to live in
 * separate notice cards.
 */
export class SyncStatusBubble {
    private root!: HTMLElement;
    private orb!: HTMLButtonElement;
    private iconEl!: HTMLElement;
    private startupPercentEl!: HTMLElement;
    private progressRing!: HTMLElement;
    private card!: HTMLElement;
    private headlineEl!: HTMLElement;
    private detailEl!: HTMLElement;
    private barEl!: HTMLElement;
    private ticksEl: HTMLElement[] = [];
    private modeEl!: HTMLElement;
    private bannerEl!: HTMLElement;
    private backlogEl!: HTMLElement;
    private phasesEl!: HTMLElement;
    private phaseRows: { row: HTMLElement; stateEl: HTMLElement }[] = [];
    private syncButton!: HTMLButtonElement;
    private logButton!: HTMLButtonElement;
    private logEl!: HTMLElement;
    private liveStatusEl!: HTMLElement;
    private messageEl!: HTMLElement;
    private messageTitleEl!: HTMLElement;
    private messageBodyEl!: HTMLElement;

    private message?: BubbleMessage;
    private isOpen = false;
    private lastSignature = "";
    private lastIcon = "";
    private lastNotes = "";
    private lastPhases = "";
    private lastMode = "";
    private lastLiveStatus = "";
    private timer?: number;
    private isMounted = false;
    private noticeAPI?: NoticeCapableAPI;

    constructor(
        private readonly core: LiveSyncCore,
        private readonly app: App,
        private readonly pluginId: string
    ) {}

    mount(): void {
        if (this.isMounted) return;
        this.isMounted = true;

        const root = document.body.createDiv({ cls: "livesync-bubble" });
        if (Platform.isMobile) root.addClass("is-mobile");
        this.root = root;

        this.orb = root.createEl("button", {
            cls: "lsb-orb",
            attr: {
                type: "button",
                "aria-label": "Self-hosted LiveSync status",
                "aria-expanded": "false",
                "aria-controls": "livesync-status-bubble-card",
            },
        });
        this.progressRing = this.orb.createSpan({ cls: "lsb-progress-ring is-hidden" });
        this.orb.createSpan({ cls: "lsb-ring" });
        this.iconEl = this.orb.createSpan({ cls: "lsb-icon" });
        // The percentage is decoration: the orb's aria-label already carries the full sentence.
        this.startupPercentEl = this.orb.createSpan({
            cls: "lsb-startup-percent",
            attr: { "aria-hidden": "true" },
        });
        this.startupPercentEl.hidden = true;

        this.card = root.createDiv({
            cls: "lsb-card",
            attr: {
                id: "livesync-status-bubble-card",
                role: "dialog",
                "aria-label": "Self-hosted LiveSync status and actions",
                "aria-hidden": "true",
                tabindex: "-1",
            },
        });

        const head = this.card.createDiv({ cls: "lsb-head" });
        head.createSpan({ cls: "lsb-state-dot" });
        head.createSpan({ cls: "lsb-brand", text: "Self-hosted LiveSync" });
        // How syncs are triggered (live, periodic, on events); a status part, not a queue.
        this.modeEl = head.createSpan({ cls: "lsb-mode" });
        this.modeEl.hidden = true;
        const closeButton = head.createEl("button", {
            cls: "lsb-close",
            text: "×",
            attr: { type: "button", "aria-label": "Close the status card", title: "Close" },
        });

        this.headlineEl = this.card.createDiv({ cls: "lsb-headline" });
        this.barEl = this.card.createDiv({
            cls: "lsb-bar",
            attr: {
                role: "progressbar",
                "aria-valuemin": "0",
                "aria-valuemax": "100",
                "aria-label": "Sync progress",
            },
        });
        this.barEl.createSpan({ cls: "lsb-bar-fill" });
        this.ticksEl = STARTUP_STAGE_TICKS.map((position) =>
            this.barEl.createSpan({
                cls: "lsb-bar-tick",
                attr: { style: `left: ${Math.round(position * 100)}%`, "aria-hidden": "true" },
            })
        );
        this.barEl.hidden = true;
        this.detailEl = this.card.createDiv({ cls: "lsb-detail" });

        this.bannerEl = this.card.createDiv({ cls: "lsb-banner" });
        this.bannerEl.hidden = true;
        this.backlogEl = this.card.createDiv({ cls: "lsb-backlog" });
        this.backlogEl.hidden = true;

        // The six start-up phases with their live state; built on the first refresh.
        this.phasesEl = this.card.createDiv({ cls: "lsb-phases", attr: { role: "list" } });

        this.messageEl = this.card.createDiv({ cls: "lsb-message" });
        this.messageTitleEl = this.messageEl.createDiv({ cls: "lsb-message-title" });
        this.messageBodyEl = this.messageEl.createDiv({ cls: "lsb-message-body" });
        this.messageEl.hidden = true;

        const actions = this.card.createDiv({ cls: "lsb-actions" });
        const addAction = (label: string, onClick: () => void): HTMLButtonElement => {
            const button = actions.createEl("button", {
                cls: "lsb-action",
                text: label,
                attr: { type: "button" },
            });
            button.addEventListener("click", onClick);
            return button;
        };
        this.syncButton = addAction("Sync now", () => void this.handleSync());
        this.logButton = addAction("Open log", () => this.openLog());
        addAction("Settings", () => this.openSettings());

        // Secondary surface: the raw status text is the log, not the summary.
        this.logEl = this.card.createEl("details", { cls: "lsb-log" });
        this.logEl.hidden = true;
        this.logEl.createEl("summary", { cls: "lsb-log-toggle", text: "Recent activity" });
        this.liveStatusEl = this.logEl.createEl("pre", { cls: "lsb-live-status", attr: { tabindex: "0" } });

        this.orb.addEventListener("click", () => this.toggle());
        closeButton.addEventListener("click", () => this.close());
        this.card.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                this.close();
            }
        });
        document.addEventListener("pointerdown", this.handlePointerDown, true);

        this.noticeAPI = this.core.services.API as unknown as NoticeCapableAPI;
        this.noticeAPI.setNoticeHandler?.((message, duration) =>
            this.showMessage("LiveSync", message, duration ?? 5000)
        );
        this.timer = window.setInterval(() => {
            if (document.visibilityState !== "hidden") this.refresh();
        }, 1000);
        this.position();
        this.refresh();
    }

    destroy(): void {
        if (!this.isMounted) return;
        this.isMounted = false;
        if (this.timer !== undefined) window.clearInterval(this.timer);
        document.removeEventListener("pointerdown", this.handlePointerDown, true);
        this.noticeAPI?.setNoticeHandler?.(null);
        this.root.remove();
    }

    showMessage(title: string, body: string, duration = 8000): void {
        this.message = { title, body, until: duration > 0 ? Date.now() + duration : 0 };
        this.root.classList.toggle("has-message", !this.isOpen);
        this.refresh();
    }

    private logModule(): ModuleLog | undefined {
        try {
            return this.core.getModule(ModuleLog);
        } catch {
            // The bubble mounts before _startUp, so the log module may not exist yet.
            return undefined;
        }
    }

    private buildSnapshot(log: ModuleLog | undefined): SyncBubbleSnapshot {
        const labels = log?.statusBarLabels?.value;
        const parts = labels?.parts ?? [];
        const stats = this.core.services.replicator?.replicationStatics?.value;
        const numericValue = (part: { value?: number | string } | undefined) =>
            typeof part?.value === "number" ? part.value : 0;
        const partValue = (key: string) => numericValue(parts.find((part) => part.key === key));
        const queueText = parts
            .filter((part) => QUEUE_PART_KEYS[part.key] && numericValue(part) > 0)
            .map((part) => `${part.text.trim()} ${part.value}`)
            .join(" ");
        const configActive =
            partValue("queue-plugin-scan") > 0 ||
            /scanning customi[sz]ations|customi[sz]ation sync/i.test(labels?.status ?? "");

        return {
            ready: this.core.services.appLifecycle.isReady(),
            startup: startupProgress.value,
            syncStatus: stats?.syncStatus ?? "",
            maxPullSeq: stats?.maxPullSeq ?? 0,
            lastSyncPullSeq: stats?.lastSyncPullSeq ?? 0,
            maxPushSeq: stats?.maxPushSeq ?? 0,
            lastSyncPushSeq: stats?.lastSyncPushSeq ?? 0,
            queueText,
            configActive,
            statusText: labels?.status ?? "",
            warningText: log?.statusMessages?.value ?? "",
            couchDBPhase: stats?.couchDB?.phase,
            phaseStates: startupProgress.value.phaseStates,
            hiddenFilesActive: partValue("queue-hidden-files") > 0,
        };
    }

    /** The text that used to sit in the top-right overlay, deduplicated for the card. */
    private liveStatusText(log: ModuleLog | undefined): string {
        const labels = log?.statusBarLabels?.value;
        const lines: string[] = [];
        const seen = new Set<string>();
        const push = (text: string | undefined) => {
            if (!text) return;
            for (const raw of text.split("\n")) {
                const line = raw.trim();
                if (line === "" || seen.has(line)) continue;
                seen.add(line);
                lines.push(line);
            }
        };

        push((labels?.parts ?? []).map((part) => `${part.text}${part.value ?? ""}${part.suffix ?? ""}`).join(""));
        push(labels?.message);
        push(labels?.status);
        push(log?.statusMessages?.value);
        // slice() copies, so reverse() cannot reorder the log's own array.
        push((log?.logLines ?? []).slice(-LOG_LINE_LIMIT).reverse().join("\n"));
        return lines.join("\n");
    }

    /** Keep the orb at the top-right of the active note, clear of the sidebar toggle and sidebars. */
    private position(): void {
        const view = document.querySelector<HTMLElement>(".workspace-leaf.mod-active .view-content");
        const rect = view?.getBoundingClientRect();
        if (!rect || rect.width <= 0) return;
        const margin = Platform.isMobile ? 12 : 52;
        const top = Platform.isMobile ? Math.max(60, rect.top + 12) : Math.max(12, rect.top + 12);
        this.root.addClass("is-positioned");
        this.root.setCssProps({
            left: `${Math.max(8, Math.round(rect.right - this.root.offsetWidth - margin))}px`,
            top: `${Math.round(top)}px`,
        });
    }

    private refresh(): void {
        this.position();
        if (this.message && this.message.until > 0 && Date.now() >= this.message.until) {
            this.message = undefined;
            this.root.classList.remove("has-message");
        }
        const log = this.logModule();
        const snapshot = this.buildSnapshot(log);
        this.render(deriveSyncBubbleState(snapshot));
        this.renderLive(snapshot, log);
    }

    private render(state: SyncBubbleState): void {
        const signature = JSON.stringify([
            state.tone,
            state.headline,
            state.sentence,
            state.progress,
            state.startup,
            this.message?.title,
            this.message?.body,
        ]);
        if (signature === this.lastSignature) return;
        this.lastSignature = signature;

        for (const tone of TONE_CLASSES) this.root.classList.toggle(`is-${tone}`, tone === state.tone);
        // Pre-computed strings, so the CSS needs no calc() arithmetic on the custom properties.
        const percent = Math.round((state.progress?.fraction ?? 0) * 100);
        this.root.style.setProperty("--lsb-progress-percent", `${percent}%`);
        this.root.style.setProperty("--lsb-progress-scale", String(percent / 100));
        if (state.icon !== this.lastIcon) {
            setIcon(this.iconEl, state.icon);
            this.lastIcon = state.icon;
        }
        const detail = state.sentence ?? state.progress?.label ?? "";
        this.headlineEl.textContent = state.headline;
        this.detailEl.textContent = detail;
        this.orb.setAttr("aria-label", `Self-hosted LiveSync: ${state.headline}. ${detail}`);
        this.syncButton.classList.toggle("is-primary", state.tone === "ready");
        this.logButton.classList.toggle("is-primary", state.tone === "error");

        const progress = state.progress;
        this.barEl.hidden = progress === undefined;
        if (progress) {
            this.barEl.setAttr("aria-valuenow", String(percent));
            this.barEl.setAttr("aria-valuetext", progress.label.replace(/ · /g, ", ").replace(/%$/, " per cent"));
            this.barEl.setAttr("aria-label", state.tone === "starting" ? "Start-up progress" : "Sync progress");
        }
        const showTicks = progress?.stage !== undefined;
        for (const tick of this.ticksEl) tick.hidden = !showTicks;

        const startup = state.startup;
        this.startupPercentEl.hidden = startup === undefined;
        if (startup) {
            this.startupPercentEl.textContent = `${startup.percent}%`;
            // Counts belong in the tooltip only; paths and file names never reach the bubble.
            if (startup.total > 0) {
                this.startupPercentEl.setAttr("title", `${startup.completed} / ${startup.total}`);
            } else {
                this.startupPercentEl.removeAttribute("title");
            }
        }
        // The arc reports progress: determinate while totals are known, breathing while they are not.
        const showArc = state.tone === "syncing" || state.tone === "starting";
        this.progressRing.classList.toggle("is-hidden", !showArc);
        this.progressRing.classList.toggle("is-indeterminate", showArc && progress === undefined);

        const hasMessage = this.message !== undefined;
        this.messageEl.hidden = !hasMessage;
        if (this.message) {
            this.messageTitleEl.textContent = this.message.title;
            this.messageBodyEl.textContent = this.message.body;
        }
        this.root.classList.toggle("has-message", hasMessage && !this.isOpen);
    }

    /** The banner and backlog change on every poll, so they skip the orb's signature guard. */
    private renderLive(snapshot: SyncBubbleSnapshot, log: ModuleLog | undefined): void {
        const { banner, backlog } = deriveSyncBubbleNotes(snapshot);
        const notes = `${banner}\n${backlog}`;
        if (notes !== this.lastNotes) {
            this.lastNotes = notes;
            this.bannerEl.textContent = banner;
            this.bannerEl.hidden = banner === "";
            this.backlogEl.textContent = backlog;
            this.backlogEl.hidden = backlog === "";
        }

        this.renderPhases(deriveSyncBubblePhases(snapshot));

        const mode = log?.statusBarLabels?.value?.parts?.find((part) => part.key === "sync-mode");
        const modeText = `${mode?.text ?? ""}\n${mode?.title ?? ""}`;
        if (modeText !== this.lastMode) {
            this.lastMode = modeText;
            this.modeEl.hidden = mode === undefined;
            this.modeEl.textContent = mode?.text ?? "";
            if (mode?.title) this.modeEl.setAttr("title", mode.title);
            else this.modeEl.removeAttribute("title");
        }

        const text = this.liveStatusText(log);
        if (text !== this.lastLiveStatus) {
            this.lastLiveStatus = text;
            this.liveStatusEl.textContent = text;
            this.logEl.hidden = text === "";
        }
    }

    /** The six phase rows; their state changes without the card's tone changing, so they update here. */
    private renderPhases(phases: SyncBubblePhase[]): void {
        const signature = phases.map((phase) => `${phase.key}:${phase.state}:${phase.detail}`).join("\n");
        if (signature === this.lastPhases) return;
        this.lastPhases = signature;

        if (this.phaseRows.length === 0) {
            this.phaseRows = phases.map((phase) => {
                const row = this.phasesEl.createDiv({ cls: "lsb-phase", attr: { role: "listitem" } });
                row.createSpan({ cls: "lsb-phase-dot", attr: { "aria-hidden": "true" } });
                row.createSpan({ cls: "lsb-phase-label", text: phase.label });
                return { row, stateEl: row.createSpan({ cls: "lsb-phase-state" }) };
            });
        }

        phases.forEach((phase, index) => {
            const { row, stateEl } = this.phaseRows[index];
            const stateWord = PHASE_STATE_WORDS[phase.state];
            row.className = `lsb-phase is-${phase.state}`;
            stateEl.textContent = phase.detail || stateWord;
            row.setAttr("aria-label", `${phase.label}: ${stateWord}${phase.detail ? `, ${phase.detail}` : ""}`);
        });
    }

    private toggle(): void {
        if (this.isOpen) this.close();
        else this.open();
    }

    private open(): void {
        this.isOpen = true;
        this.root.classList.add("is-open");
        this.root.classList.remove("has-message");
        this.orb.setAttr("aria-expanded", "true");
        this.card.setAttr("aria-hidden", "false");
        if (this.message && this.message.until > 0) {
            this.message.until = Math.max(this.message.until, Date.now() + 15000);
        }
        this.card.focus({ preventScroll: true });
    }

    private close(): void {
        this.isOpen = false;
        this.root.classList.remove("is-open");
        this.root.classList.toggle("has-message", this.message !== undefined);
        this.orb.setAttr("aria-expanded", "false");
        this.card.setAttr("aria-hidden", "true");
        if (this.card.contains(document.activeElement)) this.orb.focus({ preventScroll: true });
    }

    private async handleSync(): Promise<void> {
        await requestUserInitiatedReplication(this.core.services);
        this.refresh();
    }

    private openLog(): void {
        this.close();
        void this.app.commands.executeCommandById(`${this.pluginId}:view-log`);
    }

    private openSettings(): void {
        this.close();
        try {
            openObsidianSettings(this.app, this.pluginId);
        } catch (error) {
            this.showMessage("LiveSync settings", error instanceof Error ? error.message : String(error));
        }
    }

    private readonly handlePointerDown = (event: PointerEvent): void => {
        if (!this.isOpen) return;
        const target = event.target;
        if (target instanceof Node && this.root.contains(target)) return;
        this.close();
    };
}
