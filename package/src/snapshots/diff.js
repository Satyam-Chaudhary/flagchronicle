function findValueDifferences(before, after, path = "value") {
    if (before === after || (before === undefined && after === undefined)) {
        return [];
    }

    if (
        before === null ||
        after === null ||
        typeof before !== "object" ||
        typeof after !== "object" ||
        Array.isArray(before) !== Array.isArray(after)
    ) {
        return [
            {
                path,
                before,
                after,
            },
        ];
    }

    if (Array.isArray(before)) {
        if (before.length !== after.length) {
            return [
                {
                    path,
                    before,
                    after,
                },
            ];
        }

        return before.flatMap((item, index) =>
            findValueDifferences(item, after[index], `${path}[${index}]`),
        );
    }

    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);

    return [...keys].flatMap((key) =>
        findValueDifferences(before[key], after[key], `${path}.${key}`),
    );
}

export function compareSnapshots(snapshotA, snapshotB) {
    const flagsA = new Map(snapshotA.flags.map((flag) => [flag.name, flag]));

    const flagsB = new Map(snapshotB.flags.map((flag) => [flag.name, flag]));

    const added = [];

    for (const [name, flag] of flagsB) {
        if (!flagsA.has(name)) {
            added.push({
                name,
                type: "added",
                before: null,
                after: flag,
            });
        }
    }

    const removed = [];

    for (const [name, flag] of flagsA) {
        if (!flagsB.has(name)) {
            removed.push({
                name,
                type: "removed",
                before: flag,
                after: null,
            });
        }
    }

    const changed = [];

    for (const [name, flagA] of flagsA) {
        const flagB = flagsB.get(name);

        if (!flagB) continue;

        const stateDiff = flagA.enabled !== flagB.enabled;
        const valueDiff = findValueDifferences(flagA.value, flagB.value);

        if (stateDiff || valueDiff.length > 0) {
            changed.push({
                name,
                type: "changed",
                before: flagA,
                after: flagB,
                stateChanged: stateDiff,
                valueDifferences: valueDiff,
            });
        }
    }
    const valueChanged = [];

    for (const [name, flagA] of flagsA) {
        const flagB = flagsB.get(name);

        if (flagB) {
            const differences = findValueDifferences(flagA.value, flagB.value);

            if (differences.length > 0) {
                valueChanged.push({
                    name,
                    type: "value_changed",
                    before: flagA,
                    after: flagB,
                    differences,
                });
            }
        }
    }

    return {
        summary: {
            added: added.length,
            removed: removed.length,
            changed: changed.length,
        },
        changes: [...added, ...removed, ...changed],
    };
}
