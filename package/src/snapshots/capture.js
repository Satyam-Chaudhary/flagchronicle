import { getEvaluations, getIdentity } from '../instrumentation/collector.js'
import { saveSnapshot } from '../storage/database.js'

export function buildSnapshot() {
    const identity = getIdentity()
    const evaluations = getEvaluations()

    return {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        source: 'live',

        identity: {
            identifier: identity.identifier,
            traits: { ...identity.traits },
        },

        flags: evaluations.map((flag) => ({
            name: flag.name,
            enabled: flag.enabled,
            value: flag.value,
            observations: { ...flag.observations },
            lastObserved: flag.lastObserved,
        })),

        metadata: {
            url: window.location.href,
        },
    }
}

export async function captureSnapshot() {
    const snapshot = buildSnapshot()

    await saveSnapshot(snapshot)

    return snapshot
}