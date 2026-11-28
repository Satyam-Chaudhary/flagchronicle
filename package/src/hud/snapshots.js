export function renderSnapshots(snapshots, selectedSnapshots = []) {
    return `
        <div class="snapshots-view">
            <h3>Snapshots</h3>
            <p class="subtitle">Saved states of your feature flags.</p>

            <button class="capture-snapshot">+ Capture Snapshot</button>
            ${
                selectedSnapshots.length === 2
                    ? `<button class="compare-snapshots">Compare Selected</button>`
                    : ""
            }

            ${
                snapshots.length === 0
                    ? `
                        <div class="empty-state">
                            <h3>No snapshots yet</h3>
                            <p>Capture the current flag state to create your first snapshot.</p>
                        </div>
                    `
                    : `
                        <div class="snapshot-list">
                            ${snapshots
                                .map((snapshot) => {
                                    const isSelected =
                                        selectedSnapshots.includes(snapshot.id);

                                    return `
                                            <div class="snapshot-card ${isSelected ? "snapshot-selected" : ""}" data-snapshot-id="${snapshot.id}">
                                                <button class="snapshot-delete" data-snapshot-id="${snapshot.id}" title="Delete snapshot">✕</button>
                                                <strong>${snapshot.identity?.identifier || "Anonymous"}</strong>
                                                
                                                <span>${snapshot.flags.length} flags</span>
                                                <button class="snapshot-select" data-snapshot-id="${snapshot.id}" title="Select for comparison">
                                                    ${isSelected ? "Selected ✓" : "Compare"}
                                                </button>
                                                ${
                                                    snapshot.metadata?.context?.type === "evaluation" &&
                                                    snapshot.metadata.context.flagName &&
                                                    snapshot.metadata.context.method
                                                        ? `<button class="snapshot-replay" data-snapshot-id="${snapshot.id}" title="Replay evaluation">↻</button>`
                                                        : ""
                                                }
                                                <small>${new Date(snapshot.createdAt).toLocaleString()}</small>
                                                
                                            </div>
                                        `;
                                })
                                .join("")}
                        </div>
                    `
            }
        </div>
    `;
}
