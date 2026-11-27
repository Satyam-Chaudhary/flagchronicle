import { createFlagsmithInstance } from '@flagsmith/flagsmith'

let replayClient = null
let initialized = false

export async function createReplayClient() {
  if (!replayClient) {
    replayClient = createFlagsmithInstance()
  }

  if (!initialized) {
    await replayClient.init({
      environmentID: import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY,
      api: 'http://localhost:8000/api/v1/',
      cacheFlags: false,
    })

    initialized = true
  }

  return replayClient
}