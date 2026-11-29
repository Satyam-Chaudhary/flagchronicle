import { subscribe } from "../instrumentation/collector.js";
import hudStyles from "./style.css?raw";
import {
    toggleXray,
    isXrayEnabled,
    setXraySelectionHandler,
} from "../xray/index.js";
import {
    renderIdentity,
    renderFlagList,
    renderFlagDetail,
    escapeHTML,
} from "./inspector.js";
import { getEvents } from "../storage/database.js";
import { renderTimeline } from "./timeline.js";
import {
    getSandboxState,
    setSandboxContext,
    resetSandbox,
} from "../sandbox/controller.js";
import {
    renderSandbox,
    renderTraitRow,
    collectKeyValueTraits,
    renderLiveSandboxComparison,
} from "./sandbox.js";

import { renderSnapshots } from "./snapshots.js";
import { getSnapshots, deleteSnapshot } from "../storage/database.js";
import { captureSnapshot } from "../snapshots/capture.js";

import { compareSnapshots } from "../snapshots/diff.js";

import { replayEvaluation } from "../replay/engine.js";

import { compareLiveAndSandbox } from "../comparison/compareLiveAndSandbox.js";

export function mountHUD() {
    if (document.getElementById("flagchronicle-root")) return;

    const host = document.createElement("div");
    host.id = "flagchronicle-root";

    Object.assign(host.style, {
        position: "fixed",
        inset: "auto 24px 24px auto",
        zIndex: "2147483647",
    });

    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    shadow.innerHTML = `
        <style>${hudStyles}</style>

        <button class="trigger" title="FlagChronicle">⚑</button>

        <div class="panel">
            <div class="header">
                <div>
                    <div class="title">FlagChronicle</div>
                    <div class="subtitle">Live evaluation inspector</div>
                </div>
                <button class="close">×</button>
            </div>

           <div class="toolbar">
                <button class="xray-toggle" title="Toggle X-Ray">
                    <span class="toolbar-icon">◉</span>
                </button>

                <button class="timeline-toggle" title="View Timeline">
                    <span class="toolbar-icon">◷</span>
                </button>

                <button class="sandbox-toggle" title="Open Sandbox">
                    <span class="toolbar-icon">⚗</span>
                </button>

                <button class="snapshots-toggle" title="View Snapshots">
                    <span class="toolbar-icon">▤</span>
                </button>
            </div>

            <div class="body"></div>

            <div class="footer">LOCAL DEVELOPMENT · FLAGCHRONICLE</div>
        </div>
    `;

    const trigger = shadow.querySelector(".trigger");
    const panel = shadow.querySelector(".panel");
    const close = shadow.querySelector(".close");
    const body = shadow.querySelector(".body");
    const xrayButton = shadow.querySelector(".xray-toggle");
    const timelineButton = shadow.querySelector(".timeline-toggle");
    const sandboxButton = shadow.querySelector(".sandbox-toggle");
    const snapshotsButton = shadow.querySelector(".snapshots-toggle");

    function updateXrayButton() {
        const enabled = isXrayEnabled();

        xrayButton.querySelector("span:last-child").textContent = enabled
            ? "X-Ray ON"
            : "X-Ray";

        xrayButton.classList.toggle("active", enabled);
    }
    xrayButton.addEventListener("click", () => {
        toggleXray(!isXrayEnabled());
        updateXrayButton();
    });

    updateXrayButton();

    let evaluations = [];
    let identity = {
        identifier: null,
        traits: {},
        timestamp: null,
    };

    let selectedFlag = null;
    let selectedSnapshot = null;
    let activeView = "inspector";
    let selectedSnapshots = [];

    const expandedGroups = new Set();

    function updateTimelineButton() {
        timelineButton.classList.toggle("active", activeView === "timeline");
    }

    timelineButton.addEventListener("click", () => {
        activeView = activeView === "timeline" ? "inspector" : "timeline";
        selectedFlag = null;

        syncToolbarState();
        render();
    });

    sandboxButton.addEventListener("click", () => {
        activeView = "sandbox";
        selectedFlag = null;

        syncToolbarState();
        render();
    });

    snapshotsButton.addEventListener("click", () => {
        activeView = "snapshots";
        selectedFlag = null;
        syncToolbarState();
        render();
    });
    updateTimelineButton();
    syncToolbarState();

    trigger.addEventListener("click", () => {
        panel.classList.toggle("open");
    });

    close.addEventListener("click", () => {
        panel.classList.remove("open");
    });

    function renderList() {
        body.innerHTML = `
        ${renderIdentity(identity)}
        ${renderFlagList(evaluations)}
    `;

        body.querySelectorAll(".flag").forEach((element) => {
            element.addEventListener("click", () => {
                selectedFlag = element.dataset.name;
                renderDetail();
            });
        });
    }

    function renderDetail() {
        const evaluation = evaluations.find(
            (item) => item.name === selectedFlag,
        );

        if (!evaluation) {
            selectedFlag = null;
            renderList();
            return;
        }

        body.innerHTML = renderFlagDetail(evaluation);

        body.querySelector(".back").addEventListener("click", () => {
            selectedFlag = null;
            renderList();
        });
    }

    function formatReplayValue(value) {
        if (value === undefined) return "undefined";

        if (typeof value === "string") {
            try {
                value = JSON.parse(value);
            } catch {
                return value;
            }
        }

        try {
            return JSON.stringify(value, null, 2);
        } catch {
            return String(value);
        }
    }

    async function showReplayResult(result, backAction) {
        const changed =
            JSON.stringify(result.original.result) !==
            JSON.stringify(result.replay.result);

        body.innerHTML = `
            <div class="replay-view">
                <button class="replay-back">← Back</button>

                <div class="replay-heading">
                    <div class="replay-heading-label">EVALUATION REPLAY</div>
                    <h3>${escapeHTML(result.flagName)}</h3>
                    <span class="replay-method-badge">
                        ${escapeHTML(
                            result.method === "feature"
                                ? "hasFeature()"
                                : result.method === "value"
                                  ? "getValue()"
                                  : result.method,
                        )}
                    </span>
                </div>

                <div class="replay-context">
                    <div class="replay-context-item">
                        <span class="replay-context-label">IDENTITY</span>
                        <span class="replay-context-value">
                            ${escapeHTML(result.original.identity ?? "Anonymous")}
                        </span>
                    </div>

                    <div class="replay-context-item">
                        <span class="replay-context-label">TRAITS</span>
                        <pre class="replay-traits">${escapeHTML(
                            JSON.stringify(
                                result.original.identityTraits ?? {},
                                null,
                                2,
                            ),
                        )}</pre>
                    </div>
                </div>

                <div class="replay-comparison">
                    <div class="replay-result original">
                        <div class="replay-card-heading">
                            <span class="replay-card-label">RECORDED</span>
                            <h4>Original</h4>
                        </div>
                        <pre class="replay-value">${escapeHTML(formatReplayValue(result.original.result))}</pre>
                        <small>${escapeHTML(result.original.timestamp ?? "")}</small>
                    </div>

                    <div class="replay-result current">
                        <div class="replay-card-heading">
                            <span class="replay-card-label">RE-EVALUATED</span>
                            <h4>Replay</h4>
                        </div>
                        <pre class="replay-value">${escapeHTML(formatReplayValue(result.replay.result))}</pre>
                        <small>${escapeHTML(result.replay.timestamp ?? "")}</small>
                    </div>
                </div>

                <div class="replay-status ${changed ? "changed" : "unchanged"}">
                    <span class="replay-status-icon">${changed ? "!" : "✓"}</span>
                    <span>${changed ? "Evaluation result changed" : "Evaluation result unchanged"}</span>
                </div>

                <div class="replay-disclaimer">
                    <strong>Replay context</strong>
                    <p>
                        This evaluation was re-executed using the recorded identity and traits
                        against the current Flagsmith configuration. Historical configuration
                        is not restored.
                    </p>
                </div>
            </div>
        `;

        body.querySelector(".replay-back").addEventListener(
            "click",
            backAction,
        );
    }

    let timelineRenderId = 0;

    async function renderTimelineView() {
        const renderId = ++timelineRenderId;

        const events = await getEvents();

        // Prevent an older asynchronous render from overwriting a newer one.
        if (renderId !== timelineRenderId || activeView !== "timeline") {
            return;
        }

        body.innerHTML = renderTimeline(events, expandedGroups);

        body.querySelectorAll(".timeline-expand").forEach((button) => {
            button.addEventListener("click", () => {
                const groupId = button.dataset.groupId;

                if (expandedGroups.has(groupId)) {
                    expandedGroups.delete(groupId);
                } else {
                    expandedGroups.add(groupId);
                }

                renderTimelineView();
            });
        });

        body.querySelectorAll(".timeline-snapshot").forEach((button) => {
            button.addEventListener("click", async (event) => {
                event.stopPropagation();

                const eventId = button.dataset.snapshotEvent;
                const events = await getEvents();
                const timelineEvent = events.find(
                    (item) => item.id === eventId,
                );

                if (!timelineEvent) {
                    alert("Timeline event not found.");
                    return;
                }

                const snapshot = await captureSnapshot({
                    source: "timeline",
                    event: {
                        id: timelineEvent.id,
                        type: timelineEvent.type,
                        flagName: timelineEvent.flagName,
                        method: timelineEvent.method,
                        result: timelineEvent.result,
                        identity: timelineEvent.identity,
                        timestamp: timelineEvent.timestamp,
                    },
                });

                alert(
                    `Snapshot captured for ${timelineEvent.flagName || "event"}.`,
                );
            });
        });
        body.querySelectorAll(".timeline-replay").forEach((button) => {
            button.addEventListener("click", async (event) => {
                event.stopPropagation();

                const eventId = button.dataset.replayEvent;
                const events = await getEvents();
                const timelineEvent = events.find(
                    (item) => item.id === eventId,
                );

                if (!timelineEvent) {
                    alert("Timeline event not found.");
                    return;
                }

                button.disabled = true;
                button.title = "Replaying...";

                try {
                    const result = await replayEvaluation(timelineEvent);
                    await showReplayResult(result, () => {
                        renderTimelineView();
                    });
                } catch (error) {
                    alert(`Replay failed: ${error.message}`);
                    renderTimelineView();
                }
            });
        });
    }
    setXraySelectionHandler((flagName) => {
        selectedFlag = flagName;
        panel.classList.add("open");
        renderDetail();
    });

    async function renderSandboxView() {
        let state = getSandboxState();

        if (!state.evaluated) {
            body.innerHTML = `
            <div style="padding:16px">
                <h3>Identity & Trait Sandbox</h3>
                <p>Evaluating default context...</p>
            </div>
        `;

            try {
                await setSandboxContext(state.identity, state.traits);
                state = getSandboxState();
            } catch (error) {
                body.innerHTML = `
                <div style="padding:16px">
                    <h3>Identity & Trait Sandbox</h3>
                    <p>Evaluation failed: ${escapeHTML(error.message)}</p>
                </div>
            `;
                return;
            }
        }

        body.innerHTML = renderSandbox(state);
        const comparisonResult = compareLiveAndSandbox();

        const sandboxResults = body.querySelector(".sandbox-results");

        if (sandboxResults) {
            sandboxResults.insertAdjacentHTML(
                "beforeend",
                renderLiveSandboxComparison(comparisonResult),
            );
        }
        const evaluationsToggle = body.querySelector(".sandbox-results-toggle");
        const evaluationsContent = body.querySelector(
            ".sandbox-evaluations-content",
        );
        const evaluationsIcon = body.querySelector(".sandbox-toggle-icon");

        evaluationsToggle.addEventListener("click", () => {
            const isCollapsed = evaluationsContent.hidden;

            evaluationsContent.hidden = !isCollapsed;
            evaluationsIcon.textContent = isCollapsed ? "▾" : "▸";
        });
        const kvEditor = body.querySelector(".sandbox-kv-editor");
        const jsonEditor = body.querySelector(".sandbox-json-editor");

        const kvButton = body.querySelector(".trait-mode-kv");
        const jsonButton = body.querySelector(".trait-mode-json");

        const jsonTextarea = body.querySelector("#sandbox-traits");

        jsonButton.addEventListener("click", () => {
            try {
                const traits = collectKeyValueTraits(kvEditor);

                jsonTextarea.value = JSON.stringify(traits, null, 2);

                kvEditor.hidden = true;
                jsonEditor.hidden = false;

                kvButton.classList.remove("active");
                jsonButton.classList.add("active");
            } catch (error) {
                alert(error.message);
            }
        });

        kvButton.addEventListener("click", () => {
            try {
                const traits = JSON.parse(jsonTextarea.value);

                if (
                    traits === null ||
                    Array.isArray(traits) ||
                    typeof traits !== "object"
                ) {
                    throw new Error("Traits must be a JSON object.");
                }

                const rows = body.querySelector(".sandbox-trait-rows");

                rows.innerHTML = Object.entries(traits)
                    .map(([key, value]) => {
                        const type =
                            typeof value === "boolean"
                                ? "boolean"
                                : typeof value === "number"
                                  ? "number"
                                  : "string";

                        return renderTraitRow(key, value, type);
                    })
                    .join("");

                jsonEditor.hidden = true;
                kvEditor.hidden = false;

                jsonButton.classList.remove("active");
                kvButton.classList.add("active");
            } catch (error) {
                alert(`Invalid JSON: ${error.message}`);
            }
        });

        const traitRows = body.querySelector(".sandbox-trait-rows");
        const addTraitButton = body.querySelector(".trait-add");

        addTraitButton?.addEventListener("click", () => {
            traitRows?.insertAdjacentHTML("beforeend", renderTraitRow());
        });

        traitRows?.addEventListener("click", (event) => {
            if (event.target.closest(".trait-remove")) {
                event.target.closest(".sandbox-trait-row")?.remove();
            }
        });

        const identityInput = body.querySelector("#sandbox-identity");
        const traitsInput = body.querySelector("#sandbox-traits");
        const evaluateButton = body.querySelector(".sandbox-evaluate");
        const resetButton = body.querySelector(".sandbox-reset");

        evaluateButton.addEventListener("click", async () => {
            try {
                const identityValue = identityInput.value.trim();

                let traitsValue;

                if (!jsonEditor.hidden) {
                    traitsValue = JSON.parse(jsonTextarea.value);

                    if (
                        traitsValue === null ||
                        Array.isArray(traitsValue) ||
                        typeof traitsValue !== "object"
                    ) {
                        throw new Error("Traits must be a JSON object.");
                    }
                } else {
                    traitsValue = collectKeyValueTraits(kvEditor);
                }

                await setSandboxContext(
                    identityValue || "anonymous",
                    traitsValue,
                );

                renderSandboxView();
            } catch (error) {
                alert(`Sandbox error: ${error.message}`);
            }
        });

        resetButton.addEventListener("click", async () => {
            try {
                await resetSandbox();
                renderSandboxView();
            } catch (error) {
                alert(`Sandbox reset failed: ${error.message}`);
            }
        });
    }

    function syncToolbarState() {
        timelineButton.classList.toggle("active", activeView === "timeline");
        sandboxButton.classList.toggle("active", activeView === "sandbox");
        snapshotsButton.classList.toggle("active", activeView === "snapshots");
    }

    async function renderSnapshotDetail() {
        const snapshots = await getSnapshots();
        const snapshot = snapshots.find((item) => item.id === selectedSnapshot);

        if (!snapshot) {
            selectedSnapshot = null;
            renderSnapshotsView();
            return;
        }

        body.innerHTML = `
    <div class="snapshot-detail">
        <button class="snapshot-back">← Back to snapshots</button>

        <h3>Snapshot Details</h3>

        <div class="snapshot-meta">
            <p><strong>Identity:</strong> ${escapeHTML(snapshot.identity?.identifier || "Anonymous")}</p>
            <p><strong>Captured:</strong> ${new Date(snapshot.createdAt).toLocaleString()}</p>
            <p><strong>Source:</strong> ${escapeHTML(snapshot.source || "Live")}</p>
        </div>

        <h4>Flags (${snapshot.flags.length})</h4>

        <div class="snapshot-flags">
            ${snapshot.flags
                .map((flag) => {
                    const status =
                        flag.enabled === undefined
                            ? "unknown"
                            : flag.enabled
                              ? "enabled"
                              : "disabled";

                    return `
                    <div class="snapshot-flag">
                        <div class="snapshot-flag-header">
                            <strong>${escapeHTML(flag.name)}</strong>
                            <span class="snapshot-badge ${status}">
                                ${status.toUpperCase()}
                            </span>
                        </div>

                        <div class="snapshot-flag-value">
                            ${escapeHTML(JSON.stringify(flag.value, null, 2) ?? "undefined")}
                        </div>
                    </div>
                `;
                })
                .join("")}
        </div>
    </div>
`;
        body.querySelector(".snapshot-back").addEventListener("click", () => {
            selectedSnapshot = null;
            renderSnapshotsView();
        });
    }

    async function renderSnapshotsView() {
        if (selectedSnapshot) {
            await renderSnapshotDetail();
            return;
        }
        const snapshots = (await getSnapshots()).sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );

        body.innerHTML = renderSnapshots(snapshots, selectedSnapshots);
        const compareButton = body.querySelector(".compare-snapshots");

        compareButton?.addEventListener("click", () => {
            if (selectedSnapshots.length !== 2) return;

            activeView = "comparison";
            render();
        });
        body.querySelectorAll(".snapshot-select").forEach((button) => {
            button.addEventListener("click", (event) => {
                event.stopPropagation();

                const snapshotId = button.dataset.snapshotId;

                if (selectedSnapshots.includes(snapshotId)) {
                    selectedSnapshots = selectedSnapshots.filter(
                        (id) => id !== snapshotId,
                    );
                } else {
                    if (selectedSnapshots.length >= 2) {
                        alert(
                            "You can only select two snapshots for comparison.",
                        );
                        return;
                    }

                    selectedSnapshots.push(snapshotId);
                }

                renderSnapshotsView();
            });
        });

        const captureButton = body.querySelector(".capture-snapshot");

        captureButton?.addEventListener("click", async () => {
            await captureSnapshot();
            await renderSnapshotsView();
        });
        body.querySelectorAll(".snapshot-replay").forEach((button) => {
            button.addEventListener("click", async (event) => {
                event.stopPropagation();

                const snapshotId = button.dataset.snapshotId;
                const snapshots = await getSnapshots();
                const snapshot = snapshots.find(
                    (item) => item.id === snapshotId,
                );
                const evaluationEvent = snapshot?.metadata?.context;

                if (!evaluationEvent) {
                    alert("Replay context not found.");
                    return;
                }

                button.disabled = true;

                try {
                    const result = await replayEvaluation(evaluationEvent);
                    function formatReplayValue(value) {
                        if (value === undefined) return "undefined";

                        if (typeof value === "string") {
                            try {
                                value = JSON.parse(value);
                            } catch {
                                return value;
                            }
                        }

                        return JSON.stringify(value, null, 2);
                    }
                    await showReplayResult(result, () => {
                        renderSnapshotsView();
                    });
                } catch (error) {
                    alert(`Replay failed: ${error.message}`);
                    renderSnapshotsView();
                }
            });
        });

        body.querySelectorAll(".snapshot-card").forEach((card) => {
            card.addEventListener("click", () => {
                selectedSnapshot = card.dataset.snapshotId;
                renderSnapshotDetail();
            });
        });
        body.querySelectorAll(".snapshot-delete").forEach((button) => {
            button.addEventListener("click", async (event) => {
                event.stopPropagation();

                const snapshotId = button.dataset.snapshotId;

                if (!confirm("Delete this snapshot?")) return;

                await deleteSnapshot(snapshotId);
                await renderSnapshotsView();
            });
        });
    }
    async function renderComparisonView() {
        const snapshots = await getSnapshots();

        const snapshotA = snapshots.find(
            (snapshot) => snapshot.id === selectedSnapshots[0],
        );

        const snapshotB = snapshots.find(
            (snapshot) => snapshot.id === selectedSnapshots[1],
        );

        const comparison = compareSnapshots(snapshotA, snapshotB);

        body.innerHTML = `
        <div class="comparison-view">
            <div class="comparison-header">
                <button class="comparison-back">← Back</button>
                <h3>Snapshot Comparison</h3>
            </div>

            <div class="comparison-snapshots">
                <div class="comparison-snapshot">
                    <span class="comparison-label">Snapshot A</span>
                    <strong>${new Date(snapshotA.createdAt).toLocaleString()}</strong>
                    <small>${snapshotA.identity.identifier || "Anonymous"}</small>
                </div>

                <div class="comparison-divider">→</div>

                <div class="comparison-snapshot">
                    <span class="comparison-label">Snapshot B</span>
                    <strong>${new Date(snapshotB.createdAt).toLocaleString()}</strong>
                    <small>${snapshotB.identity.identifier || "Anonymous"}</small>
                </div>
            </div>

            <div class="comparison-summary">
                <div class="comparison-stat added">
                    <strong>${comparison.summary.added}</strong>
                    <span>Added</span>
                </div>

                <div class="comparison-stat removed">
                    <strong>${comparison.summary.removed}</strong>
                    <span>Removed</span>
                </div>

                <div class="comparison-stat changed">
                    <strong>${comparison.summary.changed}</strong>
                    <span>Changed</span>
                </div>
            </div>

            <div class="comparison-results">
                ${
                    comparison.changes.length === 0
                        ? `
                            <div class="comparison-empty">
                                <h4>No differences found</h4>
                                <p>These snapshots contain identical flag configurations.</p>
                            </div>
                        `
                        : comparison.changes
                              .map(
                                  (change) => `
                                    <div class="comparison-change">
                                        <div class="comparison-change-header">
                                            <strong class="comparison-flag-name">${change.name}</strong>
                                            <span class="comparison-change-badge ${change.type}">
                                                ${change.type.toUpperCase()}
                                            </span>
                                        </div>

                                        <div class="comparison-change-details">
                                            ${
                                                change.type === "added"
                                                    ? `
                                                        <div class="comparison-diff-row">
                                                            <span class="comparison-diff-path">Flag added</span>
                                                            <span class="comparison-diff-after">New in Snapshot B</span>
                                                        </div>
                                                    `
                                                    : change.type === "removed"
                                                      ? `
                                                        <div class="comparison-diff-row">
                                                            <span class="comparison-diff-path">Flag removed</span>
                                                            <span class="comparison-diff-before">Present in Snapshot A</span>
                                                        </div>
                                                      `
                                                      : `
                                                        ${
                                                            change.stateChanged
                                                                ? `
                                                                    <div class="comparison-diff-row">
                                                                        <span class="comparison-diff-path">enabled</span>
                                                                        <span class="comparison-diff-before">${change.before.enabled}</span>
                                                                        <span class="comparison-diff-arrow">→</span>
                                                                        <span class="comparison-diff-after">${change.after.enabled}</span>
                                                                    </div>
                                                                `
                                                                : ""
                                                        }

                                                        ${change.valueDifferences
                                                            .map(
                                                                (diff) => `
                                                                    <div class="comparison-diff-row">
                                                                        <span class="comparison-diff-path">${diff.path}</span>
                                                                        <span class="comparison-diff-before">${JSON.stringify(diff.before) ?? "undefined"}</span>
                                                                        <span class="comparison-diff-arrow">→</span>
                                                                        <span class="comparison-diff-after">${JSON.stringify(diff.after) ?? "undefined"}</span>
                                                                    </div>
                                                                `,
                                                            )
                                                            .join("")}
                                                      `
                                            }
                                        </div>
                                    </div>
                                `,
                              )
                              .join("")
                }
            </div>
            <details class="comparison-json">
                <summary>View Before / After JSON</summary>

                <div class="comparison-json-panels">
                    <div class="comparison-json-panel before">
                        <h5>Snapshot A</h5>
                        <pre>${JSON.stringify(snapshotA.flags, null, 2)}</pre>
                    </div>

                    <div class="comparison-json-panel after">
                        <h5>Snapshot B</h5>
                        <pre>${JSON.stringify(snapshotB.flags, null, 2)}</pre>
                    </div>
                </div>
            </details>
        </div>

    `;

        body.querySelector(".comparison-back")?.addEventListener(
            "click",
            () => {
                activeView = "snapshots";
                render();
            },
        );
    }
    function render() {
        if (activeView === "timeline") {
            renderTimelineView();
            return;
        }

        if (activeView === "sandbox") {
            renderSandboxView();
            return;
        }
        if (activeView === "snapshots") {
            renderSnapshotsView();
            return;
        }
        if (activeView === "comparison") {
            renderComparisonView();
            return;
        }

        if (selectedFlag) {
            renderDetail();
        } else {
            renderList();
        }
    }
    const unsubscribe = subscribe((data, identityData) => {
        evaluations = data;
        identity = identityData;
        render();
    });

    host._flagchronicleCleanup = () => {
        unsubscribe();
        host.remove();
    };

    return host;
}
