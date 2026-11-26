const evaluations = new Map()
const listeners = new Set()

let identity = {
  identifier: null,
  traits: {},
  timestamp: null,
}

export function recordEvaluation(name, method, result) {
  const existing = evaluations.get(name) ?? {
    name,
    enabled: undefined,
    value: undefined,
    observations: {},
    lastObserved: null,
  }

  const timestamp = new Date().toISOString()

  if (method === 'feature') {
    existing.enabled = result

    existing.observations.hasFeature = {
      result,
      timestamp,
    }
  } else if (method === 'value') {
    existing.value = result

    existing.observations.getValue = {
      result,
      timestamp,
    }
  }

  existing.lastObserved = timestamp

  evaluations.set(name, existing)

  notify()
}

export function recordIdentity(identifier, traits = {}) {
  identity = {
    identifier,
    traits: { ...traits },
    timestamp: new Date().toISOString(),
  }

  notify()
}

export function getEvaluations() {
  return Array.from(evaluations.values())
}

export function getIdentity() {
  return identity
}

export function subscribe(listener) {
  listeners.add(listener)
  listener(getEvaluations(), getIdentity())

  return () => listeners.delete(listener)
}

function notify() {
  listeners.forEach((listener) =>
    listener(getEvaluations(), getIdentity())
  )
}