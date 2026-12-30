import type { Language } from './i18n'
import { parseDocument, type ResumeDocument } from './model'
import { sampleDocument } from './sample'

export const STORAGE_KEY = 'resume-creator:document'
export const BACKUP_KEY = 'resume-creator:unreadable-backup'

export type StorageProblem = 'blocked' | 'unreadable'

export function loadDocument(storage: Storage, language: Language): { doc: ResumeDocument; problem?: StorageProblem } {
  let stored: string | null
  try {
    stored = storage.getItem(STORAGE_KEY)
  } catch {
    return { doc: sampleDocument(language), problem: 'blocked' }
  }
  if (stored === null) return { doc: sampleDocument(language) }
  try {
    return { doc: parseDocument(stored) }
  } catch {
    try {
      storage.setItem(BACKUP_KEY, stored)
    } catch {
      // The original stays in place until the first edit; nothing more we can do.
    }
    return { doc: sampleDocument(language), problem: 'unreadable' }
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
