import { getEvaluations, subscribe } from '../instrumentation/collector.js'

let overlayContainer = null
let xrayEnabled = false
let onXraySelect = null
let unsubscribeCollector = null

export function setXraySelectionHandler(handler) {
    onXraySelect = handler
}

const overlays = new Map()

export function scanFlagElements() {
    const elements = document.querySelectorAll('[data-flag]')

    return Array.from(elements).map((element) => ({
        flagName: element.getAttribute('data-flag'),
        element,
        tagName: element.tagName.toLowerCase(),
        className:
            typeof element.className === 'string'
                ? element.className
                : '',
    }))
}

function createOverlayContainer() {
    if (overlayContainer) return overlayContainer

    overlayContainer = document.createElement('div')
    overlayContainer.id = 'flagchronicle-xray-layer'

    Object.assign(overlayContainer.style, {
        position: 'fixed',
        inset: '0',
        pointerEvents: 'none',
        zIndex: '2147483646',
    })

    document.body.appendChild(overlayContainer)

    return overlayContainer
}

function createOverlay(item) {
    const box = document.createElement('div')

    const evaluations = getEvaluations()

    const evaluation = evaluations.find(
        (entry) => entry.name === item.flagName
    )

    const color =
        evaluation?.enabled === true
            ? '#22c55e'
            : evaluation?.enabled === false
                ? '#ef4444'
                : '#f59e0b'

    Object.assign(box.style, {
        position: 'fixed',
        border: `2px solid ${color}`,
        background: `${color}20`,
        boxSizing: 'border-box',
        pointerEvents: 'auto',
        cursor: 'pointer',
    })

    const label = document.createElement('div')

    label.textContent = item.flagName

    Object.assign(label.style, {
        position: 'absolute',
        top: '-24px',
        left: '0',
        padding: '3px 8px',
        background: '#f59e0b',
        color: '#111827',
        fontSize: '11px',
        fontWeight: '600',
        fontFamily: 'monospace',
        borderRadius: '4px',
        whiteSpace: 'nowrap',
    })

    box.appendChild(label)
    createOverlayContainer().appendChild(box)

    box.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()

        onXraySelect?.(item.flagName, item.element)
    })

    return box
}

function updateOverlays() {
    if (!xrayEnabled) return

    const items = scanFlagElements()

    const currentElements = new Set(items.map((item) => item.element))

    for (const [element, overlay] of overlays) {
        if (!currentElements.has(element)) {
            overlay.remove()
            overlays.delete(element)
        }
    }

    for (const item of items) {
        let overlay = overlays.get(item.element)

        if (!overlay) {
            overlay = createOverlay(item)
            overlays.set(item.element, overlay)
        }

        const evaluations = getEvaluations()

        const evaluation = evaluations.find(
            (entry) => entry.name === item.flagName
        )

        const color =
            evaluation?.enabled === true
                ? '#22c55e'
                : evaluation?.enabled === false
                    ? '#ef4444'
                    : '#f59e0b'

        Object.assign(overlay.style, {
            borderColor: color,
            background: `${color}20`,
        })

        const rect = item.element.getBoundingClientRect()

        Object.assign(overlay.style, {
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            display:
                rect.width > 0 && rect.height > 0
                    ? 'block'
                    : 'none',
        })
    }
}

export function toggleXray(enabled) {
    xrayEnabled = enabled

    if (enabled) {
        if (enabled) {
            createOverlayContainer()
            updateOverlays()

            window.addEventListener('scroll', updateOverlays, true)
            window.addEventListener('resize', updateOverlays)

            if (!unsubscribeCollector) {
                unsubscribeCollector = subscribe(() => {
                    updateOverlays()

                    requestAnimationFrame(() => { // 2x to make overlay ui adjustment 
                        requestAnimationFrame(() => {
                            updateOverlays()
                        })
                    })
                })
            }
        } else {
            window.removeEventListener('scroll', updateOverlays, true)
            window.removeEventListener('resize', updateOverlays)

            unsubscribeCollector?.()
            unsubscribeCollector = null

            overlays.forEach((overlay) => overlay.remove())
            overlays.clear()

            overlayContainer?.remove()
            overlayContainer = null
        }
    } else {
        window.removeEventListener('scroll', updateOverlays, true)
        window.removeEventListener('resize', updateOverlays)

        overlays.forEach((overlay) => overlay.remove())
        overlays.clear()

        overlayContainer?.remove()
        overlayContainer = null
    }

    return xrayEnabled
}

export function isXrayEnabled() {
    return xrayEnabled
}