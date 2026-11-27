export function renderSnapshots(snapshots) {
    return `
        <div class="snapshots-view">
            <h3>Snapshots</h3>
            <p class="subtitle">Saved states of your feature flags.</p>

            <button class="capture-snapshot">+ Capture Snapshot</button>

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
                                .map(
                                    (snapshot) => `
                                <div class="snapshot-card" data-snapshot-id="${snapshot.id}">
                                    <button class="snapshot-delete" data-snapshot-id="${snapshot.id}" title="Delete snapshot">✕</button>
                                    <strong>${snapshot.identity?.identifier || "Anonymous"}</strong>
                                    <span>${snapshot.flags.length} flags</span>
                                    <small>${new Date(snapshot.createdAt).toLocaleString()}</small>
                                </div>
                            `,
                                )
                                .join("")}
                        </div>
                    `
            }
        </div>
    `;
}
