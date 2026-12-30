import type { Editor } from '@tiptap/react'
import { createContext, useContext } from 'react'
import type { Strings } from './i18n'
import type { ResumeDocument } from './model'

/** Changes a draft of the document. A key groups quick successive edits into one undo step. */
export type Update = (recipe: (draft: ResumeDocument) => void, key?: string) => void

interface AppContext {
  update: Update
  setActiveEditor: React.Dispatch<React.SetStateAction<Editor | null>>
  t: Strings
  /** Current scale of the sheet; drag offsets need it. */
  zoom: number
}

export const AppContext = createContext<AppContext | null>(null)

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('AppContext is missing')
  return value
}
