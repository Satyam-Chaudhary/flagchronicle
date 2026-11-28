let liveClient = null;

export function setLiveClient(client) {
    liveClient = client;
}

export function getLiveClient() {
    return liveClient;
}