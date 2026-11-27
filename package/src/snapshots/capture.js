import { getEvaluations, getIdentity } from "../instrumentation/collector.js";
import { saveSnapshot } from "../storage/database.js";

export function buildSnapshot(context = {}) {
    const identity = getIdentity();
    const evaluations = getEvaluations();

    return {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        source: context.source || "live",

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
            context: context.event || null,
        },
    };
}

export async function captureSnapshot(context = {}) {
    const snapshot = buildSnapshot(context)

    await saveSnapshot(snapshot)

    return snapshot
}
