import { escapeHTML } from "./inspector.js";

function getTraitType(value) {
    if (typeof value === "boolean") return "boolean";
    if (typeof value === "number") return "number";
    return "string";
}

export function renderTraitRow(key = "", value = "", type = "string") {
    return `
        <div class="sandbox-trait-row">
            <input
                class="trait-key"
                type="text"
                placeholder="Trait key"
                value="${escapeHTML(key)}"
            />

            <input
                class="trait-value"
                type="text"
                placeholder="Trait value"
                value="${escapeHTML(String(value))}"
            />

            <select class="trait-type">
                <option value="string" ${type === "string" ? "selected" : ""}>String</option>
                <option value="number" ${type === "number" ? "selected" : ""}>Number</option>
                <option value="boolean" ${type === "boolean" ? "selected" : ""}>Boolean</option>
            </select>

            <button class="trait-remove" title="Remove trait">×</button>
        </div>
    `;
}

export function collectKeyValueTraits(container) {
    const traits = {};

    container.querySelectorAll(".sandbox-trait-row").forEach((row) => {
        const key = row.querySelector(".trait-key").value.trim();
        const value = row.querySelector(".trait-value").value;
        const type = row.querySelector(".trait-type").value;

        if (!key) return;

        let parsedValue = value;

        if (type === "number") {
            parsedValue = Number(value);

            if (!Number.isFinite(parsedValue)) {
                throw new Error(`Trait "${key}" must contain a valid number.`);
            }
        } else if (type === "boolean") {
            if (value !== "true" && value !== "false") {
                throw new Error(`Trait "${key}" must be true or false.`);
            }

            parsedValue = value === "true";
        }

        traits[key] = parsedValue;
    });

    return traits;
}

export function renderSandbox(state) {
    const traitsJSON = JSON.stringify(state.traits, null, 2);

    return `
        <div class="sandbox">
            <div class="sandbox-heading">
                <h3>Identity & Trait Sandbox</h3>
                <p>Simulate flag evaluations without changing the app's identity.</p>
            </div>

            <div class="sandbox-field">
                <label for="sandbox-identity">Identity</label>
                <input
                    id="sandbox-identity"
                    type="text"
                    value="${escapeHTML(state.identity)}"
                    placeholder="Enter an identity"
                />
            </div>

            <div class="sandbox-traits-section">
                <div class="sandbox-traits-header">
                    <label>Traits</label>

                    <div class="sandbox-trait-mode">
                        <button class="trait-mode-kv active">Key-Value</button>
                        <button class="trait-mode-json">JSON</button>
                    </div>
                </div>

                <div class="sandbox-kv-editor">
                    <div class="sandbox-trait-rows">
                        ${Object.entries(state.traits)
                            .map(([key, value]) =>
                                renderTraitRow(key, value, getTraitType(value)),
                            )
                            .join("")}
                    </div>

                    <button class="trait-add">+ Add Trait</button>
                </div>

                <div class="sandbox-json-editor" hidden>
                    <textarea
                        id="sandbox-traits"
                        rows="8"
                        spellcheck="false"
                    >${escapeHTML(traitsJSON)}</textarea>
                </div>
            </div>

            <div class="sandbox-actions">
                <button class="sandbox-evaluate">Evaluate</button>
                <button class="sandbox-reset">Reset</button>
            </div>

            <div class="sandbox-results">
                <button class="sandbox-results-toggle" type="button">
                    <span>Simulated Evaluations</span>
                    <span class="sandbox-toggle-icon">▸</span>
                </button>

                <div class="sandbox-evaluations-content" hidden>
                    <div class="sandbox-flags">
                        ${
                            Object.keys(state.flags).length
                                ? Object.entries(state.flags)
                                      .map(
                                          ([name, flag]) => `
                                            <div class="sandbox-flag ${flag.enabled ? "enabled" : "disabled"}">
                                                <div class="sandbox-flag-header">
                                                    <strong>${escapeHTML(name)}</strong>
                                                    <span class="sandbox-flag-status">
                                                        ${flag.enabled ? "ON" : "OFF"}
                                                    </span>
                                                </div>

                                                <div class="sandbox-flag-meta">
                                                    <span>Reason: ${escapeHTML(flag.reason || "UNKNOWN")}</span>
                                                </div>

                                                ${
                                                    flag.value !== undefined && flag.value !== null
                                                        ? `
                                                            <div class="sandbox-flag-value">
                                                                <span class="sandbox-value-label">Value</span>
                                                                <pre>${escapeHTML(
                                                                    typeof flag.value === "string"
                                                                        ? flag.value
                                                                        : JSON.stringify(
                                                                              flag.value,
                                                                              null,
                                                                              2,
                                                                          ),
                                                                )}</pre>
                                                            </div>
                                                        `
                                                        : ""
                                                }
                                            </div>
                                        `,
                                      )
                                      .join("")
                                : `<p>No evaluations yet.</p>`
                        }
                    </div>
                </div>
            </div>
        </div>
    `;
}
export function renderLiveSandboxComparison(result) {
    const { live, sandbox, comparison } = result;
    const changes = comparison.changes;

    function renderFlagState(flag) {
        return `
            <span class="lc-state ${flag.enabled ? "on" : "off"}">
                ${flag.enabled ? "ON" : "OFF"}
            </span>
        `;
    }

    return `
        <section class="lc-comparison">
            <div class="lc-comparison-header">
                <div>
                    <h4>Live vs Sandbox</h4>
                    <p>See how your hypothetical context changes feature evaluation.</p>
                </div>
            </div>

            <div class="lc-context-grid">
                <div class="lc-context-card live">
                    <span class="lc-context-label">LIVE CONTEXT</span>
                    <strong>${escapeHTML(live.identity.identifier || "Anonymous")}</strong>
                </div>

                <div class="lc-context-card sandbox">
                    <span class="lc-context-label">SANDBOX CONTEXT</span>
                    <strong>${escapeHTML(sandbox.identity.identifier || "Anonymous")}</strong>
                </div>
            </div>

            <div class="lc-summary">
                <div class="lc-summary-item changed">
                    <strong>${comparison.summary.changed}</strong>
                    <span>Changed</span>
                </div>

                <div class="lc-summary-item added">
                    <strong>${comparison.summary.added}</strong>
                    <span>Added</span>
                </div>

                <div class="lc-summary-item removed">
                    <strong>${comparison.summary.removed}</strong>
                    <span>Removed</span>
                </div>
            </div>

            <div class="lc-diff-list">
                ${
                    changes.length
                        ? changes.map(change => `
                            <article class="lc-diff-card ${escapeHTML(change.type)}">
                                <div class="lc-diff-title">
                                    <strong>${escapeHTML(change.name)}</strong>
                                    <span class="lc-diff-badge ${escapeHTML(change.type)}">
                                        ${escapeHTML(change.type.toUpperCase())}
                                    </span>
                                </div>

                                ${
                                    change.type === "changed"
                                        ? `
                                            <div class="lc-diff-states">
                                                <div class="lc-diff-side">
                                                    <label>Live</label>
                                                    ${renderFlagState(change.before)}
                                                </div>

                                                <div class="lc-diff-arrow">→</div>

                                                <div class="lc-diff-side">
                                                    <label>Sandbox</label>
                                                    ${renderFlagState(change.after)}
                                                </div>
                                            </div>

                                            ${
                                                JSON.stringify(change.before.value) !== JSON.stringify(change.after.value)
                                                    ? `
                                                        <div class="lc-value-diff">
                                                            <div>
                                                                <label>Live value</label>
                                                                <pre>${escapeHTML(JSON.stringify(change.before.value, null, 2) ?? "null")}</pre>
                                                            </div>
                                                            <div>
                                                                <label>Sandbox value</label>
                                                                <pre>${escapeHTML(JSON.stringify(change.after.value, null, 2) ?? "null")}</pre>
                                                            </div>
                                                        </div>
                                                    `
                                                    : ""
                                            }
                                        `
                                        : `
                                            <div class="lc-diff-description">
                                                ${change.type === "added"
                                                    ? "This flag exists in Sandbox but not in Live."
                                                    : "This flag exists in Live but not in Sandbox."
                                                }
                                            </div>
                                        `
                                }
                            </article>
                        `).join("")
                        : `
                            <div class="lc-empty">
                                <strong>No differences detected</strong>
                                <p>Live and Sandbox currently evaluate the same flags.</p>
                            </div>
                        `
                }
            </div>
        </section>
    `;
}