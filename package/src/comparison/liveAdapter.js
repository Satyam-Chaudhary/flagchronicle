import { getLiveClient } from "../instrumentation/liveClient.js";
import { getIdentity } from "../instrumentation/collector.js";

export function getLiveComparisonState() {
    const client = getLiveClient();

    if (!client) {
        throw new Error("Live Flagsmith client is not available.");
    }

    const flags = client.getAllFlags();
    const identity = getIdentity();

    return {
        identity: {
            identifier: identity.identifier,
            traits: { ...identity.traits },
        },

        flags: Object.entries(flags).map(([name, flag]) => ({
            name,
            enabled: flag.enabled,
            value: flag.value,
        })),
    };
}