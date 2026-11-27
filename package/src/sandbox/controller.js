import { createSandboxClient } from "./client";

let sandboxState = {
    identity: "anonymous",
    traits: {},
    flags: {},
    evaluated: false,
};

export async function evaluateSandbox() {
    const client = await createSandboxClient();

    await client.identify(
        sandboxState.identity,
        sandboxState.traits,
        true, // transient -- true
    );

    sandboxState.flags = client.getAllFlags();

    //console.log("[FlagChronicle Sandbox] Evaluated flags:", sandboxState.flags);
    sandboxState.evaluated = true;

    return structuredClone(sandboxState.flags);
}

export function getSandboxState() {
    return structuredClone(sandboxState);
}

export async function setSandboxIdentity(identity) {
    sandboxState.identity = identity;
    return evaluateSandbox();
}

export async function setSandboxTraits(traits) {
    sandboxState.traits = { ...traits };
    return evaluateSandbox();
}

export async function resetSandbox() {
    sandboxState = {
        identity: "anonymous",
        traits: {},
        flags: {},
        evaluated: false,
    };

    return evaluateSandbox();
}

export async function setSandboxContext(identity, traits) {
    sandboxState.identity = identity || "anonymous";
    sandboxState.traits = { ...traits };

    return evaluateSandbox();
}
