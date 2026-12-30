import { parseDocument, type ResumeDocument } from './model'
import { sampleDocument } from './sample'

export const STORAGE_KEY = 'resume-creator:document'
export const BACKUP_KEY = 'resume-creator:unreadable-backup'

export function loadDocument(storage: Storage): { doc: ResumeDocument; problem?: string } {
  let stored: string | null
  try {
    stored = storage.getItem(STORAGE_KEY)
  } catch {
    return { doc: sampleDocument(), problem: 'This browser blocks local storage. Export to JSON to keep your work.' }
  }
  if (stored === null) return { doc: sampleDocument() }
  try {
    return { doc: parseDocument(stored) }
  } catch {
    try {
      storage.setItem(BACKUP_KEY, stored)
    } catch {
      // The original stays in place until the first edit; nothing more we can do.
    }
    return { doc: sampleDocument(), problem: `Your saved resume could not be read. A copy is kept in local storage as "${BACKUP_KEY}".` }
  }
}

/** Returns false when the browser refuses, for example because the quota is full. */
export function saveDocument(storage: Storage, doc: ResumeDocument): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(doc))
    return true
  } catch {
    return false
  }
}
