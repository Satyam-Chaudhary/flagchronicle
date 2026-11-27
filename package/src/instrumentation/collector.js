import { saveEvent } from "../storage/database.js";

const evaluations = new Map();
const listeners = new Set();

let identity = {
  identifier: null,
  traits: {},
  timestamp: null,
};

export function recordEvaluation(name, method, result, metadata = {}) {
  const existing = evaluations.get(name) ?? {
    name,
    enabled: undefined,
    value: undefined,
    observations: {},
    lastObserved: null,
  };

  const timestamp = new Date().toISOString();

  persistEvent({
    id: crypto.randomUUID(),
    type: "evaluation",
    flagName: name,
    method,
    result,
    enabled: metadata.enabled,
    identity: identity.identifier,
    identityTraits: { ...identity.traits },
    timestamp,
  });

  if (method === "feature") {
    existing.enabled = result;

    existing.observations.hasFeature = {
      result,
      timestamp,
    };
  } else if (method === "value") {
    existing.value = result;

    existing.observations.getValue = {
      result,
      timestamp,
    };
  }

  existing.lastObserved = timestamp;

  evaluations.set(name, existing);

  notify();
}

export function recordIdentity(identifier, traits = {}) {
  const timestamp = new Date().toISOString();

  identity = {
    identifier,
    traits: { ...traits },
    timestamp,
  };

  persistEvent({
    id: crypto.randomUUID(),
    type: "identity",
    identifier,
    traits: { ...traits },
    timestamp,
  });

  notify();
}

export function getEvaluations() {
  return Array.from(evaluations.values());
}

export function getIdentity() {
  return identity;
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(getEvaluations(), getIdentity());

  return () => listeners.delete(listener);
}

function notify() {
  listeners.forEach((listener) => listener(getEvaluations(), getIdentity()));
}

function persistEvent(event) {
  saveEvent(event).catch((error) => {
    console.error("[FlagChronicle] Failed to persist event:", error);
  });
}