import { getLiveComparisonState } from "./liveAdapter.js";
import { getSandboxComparisonState } from "./sandboxAdapter.js";
import { compareSnapshots } from "../snapshots/diff.js";

export function compareLiveAndSandbox() {
    const live = getLiveComparisonState();
    const sandbox = getSandboxComparisonState();

    const result = compareSnapshots(live, sandbox);

    return {
        live,
        sandbox,
        comparison: result,
    };
}