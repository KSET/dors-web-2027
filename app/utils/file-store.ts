// Keeps files that were chosen before login, because login can leave the page.
const STORE = 'files'

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const opening = indexedDB.open('dors-proposal', 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE)
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const db = opening.result
      const transaction = db.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => {
        db.close()
        resolve(request.result)
      }
      transaction.onabort = () => {
        db.close()
        reject(transaction.error)
      }
    }
  })
}

export const storeFile = (key: string, file: File) => run('readwrite', store => store.put(file, key))
export const loadFile = (key: string) => run<File | undefined>('readonly', store => store.get(key))
export const removeFile = (key: string) => run('readwrite', store => store.delete(key))
export const removeAllFiles = () => run('readwrite', store => store.clear())
