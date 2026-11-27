import { createReplayClient } from './client.js'

export async function replayEvaluation(event) {
  if (!event || event.type !== 'evaluation') {
    throw new Error('Invalid evaluation event.')
  }

  if (!event.flagName || !event.method) {
    throw new Error('Event is missing flag name or evaluation method.')
  }

  const client = await createReplayClient()

  if (event.identity) {
    await client.identify(
      event.identity,
      event.identityTraits ?? {}
    )
  }

  let replayResult

  if (event.method === 'feature') {
    replayResult = client.hasFeature(event.flagName)
  } else if (event.method === 'value') {
    replayResult = client.getValue(event.flagName)
  } else {
    throw new Error(`Unsupported evaluation method: ${event.method}`)
  }

  return {
    flagName: event.flagName,
    method: event.method,

    original: {
      identity: event.identity,
      identityTraits: event.identityTraits ?? {},
      result: event.result,
      timestamp: event.timestamp,
    },

    replay: {
      identity: event.identity,
      identityTraits: event.identityTraits ?? {},
      result: replayResult,
      timestamp: new Date().toISOString(),
    },
  }
}