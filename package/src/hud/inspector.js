export function escapeHTML(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;')
}

export function renderIdentity(identity = {}) {
    const traits = identity?.traits ?? {}

    const traitRows = Object.entries(traits)
        .map(([key, value]) => {
            let displayValue

            if (value === null) {
                displayValue = 'null'
            } else if (typeof value === 'object') {
                displayValue = JSON.stringify(value, null, 2)
            } else {
                displayValue = String(value)
            }

            return `
                <div class="trait-row">
                    <div class="trait-key">${escapeHTML(key)}</div>
                    <div class="trait-value">${escapeHTML(displayValue)}</div>
                </div>
            `
        })
        .join('')

    return `
        <div class="identity">
            <div class="identity-title">CURRENT IDENTITY</div>

            <div class="identity-name">
                ${escapeHTML(identity.identifier ?? 'Anonymous')}
            </div>

            ${
                traitRows
                    ? `<div class="traits-list">${traitRows}</div>`
                    : `<div class="empty-traits">No traits available</div>`
            }
        </div>
    `
}

export function renderFlagList(evaluations = []) {
    if (!evaluations.length) {
        return `
            <div class="empty">
                No evaluations captured yet.
            </div>
        `
    }

    return `
        <div style="padding:4px 4px 12px;color:#9ca3af;font-size:11px">
            ${evaluations.length} OBSERVED FLAGS
        </div>

        ${evaluations.map((evaluation) => {
            const isBoolean = typeof evaluation.enabled === 'boolean'

            const badge = isBoolean
                ? evaluation.enabled ? 'ON' : 'OFF'
                : 'VALUE'

            const badgeClass = isBoolean
                ? evaluation.enabled ? 'on' : 'off'
                : 'neutral'

            return `
                <div class="flag" data-name="${escapeHTML(evaluation.name)}">
                    <div class="flag-name">
                        ${escapeHTML(evaluation.name)}
                    </div>

                    <div class="flag-meta">
                        <span class="badge ${badgeClass}">
                            ${badge}
                        </span>
                    </div>
                </div>
            `
        }).join('')}
    `
}


export function renderFlagDetail(evaluation) {
    function formatValue(value) {
        if (value === undefined) return 'Not observed'
        if (value === null) return 'null'

        if (typeof value === 'object') {
            try {
                return JSON.stringify(value, null, 2)
            } catch {
                return '[Unable to format value]'
            }
        }

        return String(value)
    }

    const hasBooleanState = typeof evaluation.enabled === 'boolean'

    const enabledDisplay = hasBooleanState
        ? evaluation.enabled ? 'ENABLED' : 'DISABLED'
        : 'Not observed'

    const enabledClass = hasBooleanState
        ? evaluation.enabled ? 'on' : 'off'
        : 'neutral'

    const displayValue =
        evaluation.value === null && hasBooleanState
            ? 'No additional value'
            : formatValue(evaluation.value)

    const observations = evaluation.observations ?? {}

    const observationRows = Object.keys(observations)
        .map((method) => `
            <div class="observation-row">
                <span class="observation-method">${escapeHTML(method)}</span>
                <span class="observation-check">✓</span>
            </div>
        `)
        .join('')

    return `
        <button class="back">← Back to flags</button>

        <div class="detail-name">
            ${escapeHTML(evaluation.name)}
        </div>

        <div class="detail-section">
            <div class="label">Feature state</div>
            <div class="badge ${enabledClass}">
                ${escapeHTML(enabledDisplay)}
            </div>
        </div>

        <div class="detail-section">
            <div class="label">Value</div>
            <div class="detail-value">
                ${escapeHTML(displayValue)}
            </div>
        </div>

        <div class="detail-section">
            <div class="label">Observed methods</div>
            <div class="observations-list">
                ${observationRows || '<div class="detail-value">None</div>'}
            </div>
        </div>

        <div class="detail-section">
            <div class="label">Last observed</div>
            <div class="detail-value">
                ${escapeHTML(evaluation.lastObserved ?? 'Unknown')}
            </div>
        </div>
    `
}