function deepEqual(a, b) {
    if (a === b) {
        return true;
    }

    if (
        a === null ||
        b === null ||
        typeof a !== "object" ||
        typeof b !== "object"
    ) {
        return false;
    }

    if (Array.isArray(a) !== Array.isArray(b)) {
        return false;
    }

    const keysA = Object.keys(a);
    const keysB = Object.keys(b);

    if (keysA.length !== keysB.length) {
        return false;
    }

    return keysA.every(
        (key) =>
            Object.prototype.hasOwnProperty.call(b, key) &&
            deepEqual(a[key], b[key]),
    );
}

export function compareTraits(liveTraits = {}, sandboxTraits = {}) {
    const added = [];
    const removed = [];
    const changed = [];

    const liveKeys = new Set(Object.keys(liveTraits));
    const sandboxKeys = new Set(Object.keys(sandboxTraits));

    for (const key of sandboxKeys) {
        if (!liveKeys.has(key)) {
            added.push({
                name: key,
                value: sandboxTraits[key],
            });
            continue;
        }

        if (!deepEqual(liveTraits[key], sandboxTraits[key])) {
            changed.push({
                name: key,
                before: liveTraits[key],
                after: sandboxTraits[key],
            });
        }
    }

    for (const key of liveKeys) {
        if (!sandboxKeys.has(key)) {
            removed.push({
                name: key,
                value: liveTraits[key],
            });
        }
    }

    return {
        summary: {
            added: added.length,
            removed: removed.length,
            changed: changed.length,
        },
        differences: {
            added,
            removed,
            changed,
        },
    };
}