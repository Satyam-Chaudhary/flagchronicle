import { createFlagsmithInstance } from '@flagsmith/flagsmith'

let sandboxClient = null
let initialized = false

export async function createSandboxClient() {
  if (!sandboxClient) {
    sandboxClient = createFlagsmithInstance()
  }

  if (!initialized) {
    await sandboxClient.init({
      environmentID: import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY,
      api: 'http://localhost:8000/api/v1/',
      cacheFlags: false,
    })

    initialized = true
  }

  return sandboxClient
}