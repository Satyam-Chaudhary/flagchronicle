import { getSandboxState } from "../sandbox/controller.js";

export function getSandboxComparisonState() {
    const state = getSandboxState();

    return {
        identity: {
            identifier: state.identity,
            traits: { ...state.traits },
        },

        flags: Object.entries(state.flags).map(([name, flag]) => ({
            name,
            enabled: flag.enabled,
            value: flag.value,
        })),
    };
}