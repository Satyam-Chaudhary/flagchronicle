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
                <button class="xray-toggle">◉ Enable X-Ray</button>
                <button class="timeline-toggle">◷ Timeline</button>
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

    function updateXrayButton() {
        const enabled = isXrayEnabled();

        xrayButton.textContent = enabled ? "◉ X-Ray Enabled" : "◉ Enable X-Ray";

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
    let activeView = "inspector";
    const expandedGroups = new Set();

    function updateTimelineButton() {
        timelineButton.textContent =
            activeView === "timeline" ? "← Inspector" : "◷ Timeline";
    }

    timelineButton.addEventListener("click", () => {
        activeView = activeView === "timeline" ? "inspector" : "timeline";
        selectedFlag = null;
        updateTimelineButton();
        render();
    });
    updateTimelineButton();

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
    }
    setXraySelectionHandler((flagName) => {
        selectedFlag = flagName;
        panel.classList.add("open");
        renderDetail();
    });

    function render() {
        if (activeView === "timeline") {
            renderTimelineView();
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
