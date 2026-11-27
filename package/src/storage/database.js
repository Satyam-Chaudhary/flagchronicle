const DB_NAME = 'FlagChronicle'
const DB_VERSION = 1

let dbInstance = null

export function openDatabase() {
    if (dbInstance) {
        return Promise.resolve(dbInstance)
    }

    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION)

        request.onupgradeneeded = (event) => {
            const db = event.target.result

            if (!db.objectStoreNames.contains('events')) {
                db.createObjectStore('events', {
                    keyPath: 'id',
                })
            }

            if (!db.objectStoreNames.contains('snapshots')) {
                db.createObjectStore('snapshots', {
                    keyPath: 'id',
                })
            }

            if (!db.objectStoreNames.contains('sessions')) {
                db.createObjectStore('sessions', {
                    keyPath: 'id',
                })
            }
        }

        request.onsuccess = () => {
            dbInstance = request.result
            resolve(dbInstance)
        }

        request.onerror = () => {
            reject(request.error)
        }
    })
}

export async function saveEvent(event) {
    const db = await openDatabase()

    return new Promise((resolve, reject) => {
        const transaction = db.transaction('events', 'readwrite')
        const store = transaction.objectStore('events')

        store.put(event)

        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error)
    })
}

export async function getEvents() {
    const db = await openDatabase()

    return new Promise((resolve, reject) => {
        const transaction = db.transaction('events', 'readonly')
        const store = transaction.objectStore('events')
        const request = store.getAll()

        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

export async function saveSnapshot(snapshot) {
    const db = await openDatabase()

    return new Promise((resolve, reject) => {
        const transaction = db.transaction('snapshots', 'readwrite')
        const store = transaction.objectStore('snapshots')

        store.put(snapshot)

        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error)
    })
}

export async function getSnapshots() {
    const db = await openDatabase()

    return new Promise((resolve, reject) => {
        const transaction = db.transaction('snapshots', 'readonly')
        const store = transaction.objectStore('snapshots')
        const request = store.getAll()

        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

export async function deleteSnapshot(id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction("snapshots", "readwrite");
        const store = transaction.objectStore("snapshots");

        store.delete(id);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}