import { escapeHTML } from "./inspector.js";

function formatResult(result) {
    if (typeof result === "boolean") {
        return `
            <span class="timeline-result-badge ${result ? "enabled" : "disabled"}">
                ${result ? "ON" : "OFF"}
            </span>
        `;
    }

    if (result === null || result === undefined) {
        return `<span class="timeline-result-badge unknown">NULL</span>`;
    }

    const value = typeof result === "string" ? result : JSON.stringify(result);

    return `
        <div class="timeline-result-value">
            ${escapeHTML(value)}
        </div>
    `;
}

function groupEvents(events, windowMs = 2000) {
    const sorted = events
        .slice()
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const groups = [];
    const evaluationGroups = new Map();

    for (const event of sorted) {
        if (event.type !== "evaluation") {
            groups.push({
                events: [event],
                grouped: false,
            });
            continue;
        }

        const key = JSON.stringify([
            event.flagName,
            event.method,
            event.result,
            event.identity,
        ]);

        const matchingGroups = evaluationGroups.get(key) ?? [];
        const timestamp = new Date(event.timestamp).getTime();

        const matchingGroup = matchingGroups.find(
            (group) => Math.abs(group.latestTimestamp - timestamp) <= windowMs,
        );

        if (matchingGroup) {
            matchingGroup.events.push(event);
            matchingGroup.latestTimestamp = Math.max(
                matchingGroup.latestTimestamp,
                timestamp,
            );
            matchingGroup.earliestTimestamp = Math.min(
                matchingGroup.earliestTimestamp,
                timestamp,
            );
        } else {
            const newGroup = {
                events: [event],
                grouped: true,
                latestTimestamp: timestamp,
                earliestTimestamp: timestamp,
            };

            matchingGroups.push(newGroup);
            evaluationGroups.set(key, matchingGroups);
            groups.push(newGroup);
        }
    }

    return groups.sort((a, b) => b.latestTimestamp - a.latestTimestamp);
}

export function renderTimeline(events = [], expandedGroups = new Set()) {
    if (!events.length) {
        return `
            <div class="empty">
                No events recorded yet.
            </div>
        `;
    }

    return `
        <div class="timeline">
            ${groupEvents(events)
                .map((group) => {
                    const event = group.events[0];
                    const count = group.events.length;
                    const isIdentity = event.type === "identity";
                    const groupId = event.id;
                    const isExpanded = expandedGroups.has(groupId);

                    return `
                        <div class="timeline-item ${isIdentity ? "identity-event" : ""}">
                            <div class="timeline-marker"></div>

                            <div class="timeline-content">
                                <div class="timeline-header">
                                    <div class="timeline-title">
                                        ${escapeHTML(
                                            isIdentity
                                                ? "Identity Updated"
                                                : event.flagName,
                                        )}
                                    </div>

                                    <div class="timeline-time">
                                        ${escapeHTML(
                                            event.timestamp
                                                ? new Date(
                                                      event.timestamp,
                                                  ).toLocaleTimeString()
                                                : "",
                                        )}
                                    </div>
                                        <button
                                            class="timeline-snapshot"
                                            data-snapshot-event="${escapeHTML(groupId)}"
                                            title="Capture snapshot of current state"
                                            aria-label="Capture snapshot"
                                        >
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                width="14"
                                                height="14"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                stroke-width="1.8"
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                            >
                                                <path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/>
                                                <circle cx="12" cy="13" r="3.5"/>
                                            </svg>
                                        </button>                                
                                </div>

                                ${
                                    isIdentity
                                        ? `
                                            <div class="timeline-description">
                                                ${escapeHTML(event.identifier ?? "Unknown identity")}
                                            </div>
                                          `
                                        : `
                                           <div class="timeline-meta">
    <span class="timeline-method">
        ${escapeHTML(event.method ?? "unknown")}
    </span>

    ${formatResult(event.result)}

    ${
        count > 1
            ? `
                <button
                    class="timeline-expand"
                    data-group-id="${escapeHTML(groupId)}"
                >
                    ${count} evaluations ${isExpanded ? "▲" : "▼"}
                </button>
              `
            : ""
    }
</div>

${
    count > 1 && isExpanded
        ? `
            <div class="timeline-expanded">
                ${group.events
                    .map(
                        (individualEvent) => `
                    <div class="timeline-expanded-event">
                        <span class="timeline-expanded-time">
                            ${escapeHTML(
                                new Date(
                                    individualEvent.timestamp,
                                ).toLocaleTimeString(),
                            )}
                        </span>

                        <span class="timeline-expanded-identity">
                            ${escapeHTML(individualEvent.identity ?? "Unknown identity")}
                        </span>
                    </div>
                `,
                    )
                    .join("")}
            </div>
          `
        : ""
}
                                          `
                                }
                            </div>
                        </div>
                    `;
                })
                .join("")}
        </div>
    `;
}
