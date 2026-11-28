import { instrumentFlagsmith } from './instrumentation/flagsmith.js'
import { mountHUD } from './hud/index.js'
import { scanFlagElements, toggleXray } from './xray/index.js'
import { openDatabase, getEvents } from './storage/database.js'
// import { replayEvaluation } from './replay/engine.js'
import { setLiveClient } from './instrumentation/liveClient.js'

const FlagChronicle = {
    async attach({ flagsmith }) {
        if (!flagsmith) {
            throw new Error('[FlagChronicle] A Flagsmith instance is required.')
        }

        await openDatabase()
        setLiveClient(flagsmith)
        instrumentFlagsmith(flagsmith)
        mountHUD()

        console.info('[FlagChronicle] Attached successfully.')
    },

    async getHistory() {
        const events = await getEvents()

        return events.sort(
            (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
        )
    },
//     async replay(event) {
//     return replayEvaluation(event)
// },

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