import { instrumentFlagsmith } from './instrumentation/flagsmith.js'
import { mountHUD } from './hud/index.js'
import { scanFlagElements, toggleXray } from './xray/index.js'

const FlagChronicle = {
  attach({ flagsmith }) {
    if (!flagsmith) {
      throw new Error('[FlagChronicle] A Flagsmith instance is required.')
    }

    instrumentFlagsmith(flagsmith)
    mountHUD()

    console.info('[FlagChronicle] Attached successfully.')
  },

  scan() {
    return scanFlagElements()
  },

  enableXray() {
    toggleXray(true)
  },

  disableXray() {
    toggleXray(false)
  },
}

export default FlagChronicle