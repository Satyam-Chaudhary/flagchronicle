import { getLiveComparisonState } from "./liveAdapter.js";
import { getSandboxComparisonState } from "./sandboxAdapter.js";
import { compareSnapshots } from "../snapshots/diff.js";
import { compareTraits } from "./traitDiff.js";

export function compareLiveAndSandbox() {
    const live = getLiveComparisonState();
    const sandbox = getSandboxComparisonState();

    const result = compareSnapshots(live, sandbox);

    const traitComparison = compareTraits(
        live.identity.traits,
        sandbox.identity.traits,
    );

    return {
        live,
        sandbox,
        comparison: result,
        traitComparison,
    };
}