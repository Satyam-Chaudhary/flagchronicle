import { subscribe } from '../instrumentation/collector.js'
import hudStyles from './style.css?raw'
import {
    toggleXray,
    isXrayEnabled,
    setXraySelectionHandler,
} from '../xray/index.js'


export function mountHUD() {
    if (document.getElementById('flagchronicle-root')) return

    const host = document.createElement('div')
    host.id = 'flagchronicle-root'

    Object.assign(host.style, {
        position: 'fixed',
        inset: 'auto 24px 24px auto',
        zIndex: '2147483647',
    })

    document.body.appendChild(host)

    const shadow = host.attachShadow({ mode: 'open' })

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
    </div>

      <div class="body"></div>

      <div class="footer">LOCAL DEVELOPMENT · FLAGCHRONICLE</div>
    </div>
  `

    const trigger = shadow.querySelector('.trigger')
    const panel = shadow.querySelector('.panel')
    const close = shadow.querySelector('.close')
    const body = shadow.querySelector('.body')
    const xrayButton = shadow.querySelector('.xray-toggle')

    function updateXrayButton() {
        const enabled = isXrayEnabled()

        xrayButton.textContent = enabled
            ? '◉ X-Ray Enabled'
            : '◉ Enable X-Ray'

        xrayButton.classList.toggle('active', enabled)
    }

    xrayButton.addEventListener('click', () => {
        toggleXray(!isXrayEnabled())
        updateXrayButton()
    })

    updateXrayButton()

    let evaluations = []
    let identity = {
        identifier: null,
        traits: {},
        timestamp: null,
    }
    let selectedFlag = null

    trigger.addEventListener('click', () => {
        panel.classList.toggle('open')
    })

    close.addEventListener('click', () => {
        panel.classList.remove('open')
    })

    function renderIdentity() {
        const traits = identity.traits ?? {}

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

      ${traitRows
                ? `<div class="traits-list">${traitRows}</div>`
                : `<div class="empty-traits">No traits available</div>`
            }
    </div>
  `
    }
    function renderList() {
        if (!evaluations.length) {
            body.innerHTML = `
      ${renderIdentity()}

      <div class="empty">
        No evaluations captured yet.
      </div>
    `
            return
        }

        body.innerHTML = `
    ${renderIdentity()}

    <div style="padding:4px 4px 12px;color:#9ca3af;font-size:11px">
      ${evaluations.length} OBSERVED FLAGS
    </div>

    ${evaluations.map((evaluation) => {
            const isBoolean = typeof evaluation.value === 'boolean'

            const badge = isBoolean
                ? evaluation.value ? 'ON' : 'OFF'
                : 'VALUE'

            const badgeClass = isBoolean
                ? evaluation.value ? 'on' : 'off'
                : 'neutral'

            return `
        <div class="flag" data-name="${escapeHTML(evaluation.name)}">
          <div class="flag-name">
            ${escapeHTML(evaluation.name)}
          </div>

          <div class="flag-meta">
            <span>${escapeHTML(evaluation.type)}</span>
            <span class="badge ${badgeClass}">${badge}</span>
          </div>
        </div>
      `
        }).join('')}
  `

        body.querySelectorAll('.flag').forEach((element) => {
            element.addEventListener('click', () => {
                selectedFlag = element.dataset.name
                renderDetail()
            })
        })
    }

    function renderDetail() {
        const evaluation = evaluations.find(
            (item) => item.name === selectedFlag
        )

        if (!evaluation) {
            selectedFlag = null
            renderList()
            return
        }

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

        // null from getValue() isn't useful as a separate value
        // when the boolean state has already been observed.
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

        body.innerHTML = `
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

        body.querySelector('.back').addEventListener('click', () => {
            selectedFlag = null
            renderList()
        })
    }

    setXraySelectionHandler((flagName) => {
        selectedFlag = flagName
        panel.classList.add('open')
        renderDetail()
    })

    function render() {
        if (selectedFlag) {
            renderDetail()
        } else {
            renderList()
        }
    }

    const unsubscribe = subscribe((data, identityData) => {
        evaluations = data
        identity = identityData
        render()
    })
    host._flagchronicleCleanup = () => {
        unsubscribe()
        host.remove()
    }

    return host
}

function escapeHTML(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;')
}