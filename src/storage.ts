import { get, set } from 'idb-keyval'
import { fromBackup, toBackup, type Tree } from './tree'

// The tree lives in this browser's IndexedDB, in the same format as a backup file.
const KEY = 'family-tree'
const channel = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : undefined

export async function loadTree(): Promise<Tree> {
  const saved = await get<string>(KEY)
  return saved === undefined ? [] : fromBackup(saved)
}

let queue: Promise<unknown> = Promise.resolve()

/** Saves in order, then tells other open tabs to pick up the change. */
export function saveTree(tree: Tree): Promise<void> {
  const job = queue.then(() => set(KEY, toBackup(tree))).then(() => channel?.postMessage('saved'))
  queue = job.catch(() => {})
  return job
}

export function onSavedElsewhere(fn: () => void) {
  channel?.addEventListener('message', fn)
  return () => channel?.removeEventListener('message', fn)
}

// Small conveniences that may be missing in private windows.
export const remember = (key: string, value: string) => {
  try { localStorage.setItem(`family-tree:${key}`, value) } catch { /* not important */ }
}
export const recall = (key: string) => {
  try { return localStorage.getItem(`family-tree:${key}`) } catch { return null }
}

/** Crops a picture to a square and shrinks it, so hundreds of photos still fit. */
export async function shrinkPhoto(file: File, size = 320): Promise<string> {
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}
