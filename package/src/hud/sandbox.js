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
                <h4>Simulated Evaluations</h4>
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
    `;
}
