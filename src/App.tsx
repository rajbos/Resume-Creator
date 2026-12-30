import type { Editor } from '@tiptap/react'
import { produce } from 'immer'
import { Braces, Download, FileUp, Redo2, RotateCcw, Undo2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppContext, type Update } from './context'
import { downloadJson, fileBaseName } from './files'
import { createHistory, record, redo, undo } from './history'
import { ImportError, parseDocument, type ResumeDocument } from './model'
import { sampleDocument } from './sample'
import { Sheet } from './Sheet'
import { loadDocument, saveDocument, STORAGE_KEY } from './storage'
import { Toolbar } from './Toolbar'

const SHEET_PX = (210 * 96) / 25.4

type SaveState = 'sample' | 'saving' | 'saved' | 'failed'
const saveLabels: Record<SaveState, string> = {
  sample: 'Example data',
  saving: 'Saving…',
  saved: 'Saved in this browser',
  failed: 'Not saved: storage is full or blocked',
}

export function App() {
  const [initial] = useState(() => ({ ...loadDocument(localStorage), stored: hasStored() }))
  const [history, setHistory] = useState(() => createHistory(initial.doc))
  const [message, setMessage] = useState<string | null>(initial.problem ?? null)
  const [saveState, setSaveState] = useState<SaveState>(initial.stored && !initial.problem ? 'saved' : 'sample')
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null)
  const [zoom, setZoom] = useState(1)
  const workspace = useRef<HTMLElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const doc = history.present

  const replace = useCallback((next: ResumeDocument) => {
    const now = Date.now()
    setHistory((h) => record(h, next, undefined, now))
  }, [])
  const update = useCallback<Update>((recipe, key) => {
    const now = Date.now()
    setHistory((h) => record(h, produce(h.present, (draft) => { recipe(draft) }), key, now))
  }, [])

  // Save shortly after each change, and at once when the page goes away.
  const savedDoc = useRef(doc)
  useEffect(() => {
    if (savedDoc.current === doc) return
    const save = () => {
      if (savedDoc.current === doc) return
      const ok = saveDocument(localStorage, doc)
      if (ok) savedDoc.current = doc
      setSaveState(ok ? 'saved' : 'failed')
    }
    setSaveState('saving')
    const timer = setTimeout(save, 300)
    window.addEventListener('pagehide', save)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', save)
    }
  }, [doc])

  // Follow edits made in another tab, so the tabs don't overwrite each other.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return
      try {
        const next = parseDocument(event.newValue)
        savedDoc.current = next
        replace(next)
        setSaveState('saved')
      } catch {
        // Written by something else; keep what is on screen.
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [replace])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      if (event.target instanceof HTMLInputElement) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      event.preventDefault()
      event.stopPropagation()
      setHistory(key === 'y' || event.shiftKey ? redo : undo)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  useEffect(() => {
    const element = workspace.current!
    const observer = new ResizeObserver(() => setZoom(Math.min(1, (element.clientWidth - 24) / SHEET_PX)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Browsers use the page title as the suggested PDF file name.
  useEffect(() => {
    let title = document.title
    const before = () => {
      title = document.title
      document.title = fileBaseName(doc)
    }
    const after = () => { document.title = title }
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [doc])

  const importFile = async (file: File) => {
    try {
      if (file.size > 10_000_000) throw new ImportError('This file is too large to be a resume.')
      replace(parseDocument(await file.text()))
      setMessage(`Imported ${file.name}. Use Undo to go back.`)
    } catch (error) {
      setMessage(error instanceof ImportError ? error.message : 'This file could not be read.')
    }
  }

  const context = useMemo(() => ({ update, setActiveEditor, zoom }), [update, zoom])

  return (
    <AppContext.Provider value={context}>
      <div className="chrome">
        <div className="topbar">
          <strong className="brand">Resume Creator</strong>
          <span className={`save-state ${saveState}`} role="status">{saveLabels[saveState]}</span>
          <div className="actions">
            <button type="button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!history.past.length} onClick={() => setHistory(undo)}><Undo2 size={16} /></button>
            <button type="button" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!history.future.length} onClick={() => setHistory(redo)}><Redo2 size={16} /></button>
            <button type="button" onClick={() => { replace(sampleDocument()); setMessage('Example data loaded. Use Undo to go back.') }}><RotateCcw size={16} /> <span>Load example</span></button>
            <button type="button" onClick={() => fileInput.current?.click()}><FileUp size={16} /> <span>Import JSON</span></button>
            <button type="button" onClick={() => downloadJson(doc)}><Braces size={16} /> <span>Export JSON</span></button>
            <button type="button" className="primary" title='Choose "Save as PDF" in the print window' onClick={async () => { await document.fonts.ready; window.print() }}><Download size={16} /> <span>Save as PDF</span></button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              data-testid="import-input"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void importFile(file)
              }}
            />
          </div>
        </div>
        <Toolbar editor={activeEditor} doc={doc} update={update} />
        {message && (
          <div className="message" role="alert">
            {message}
            <button type="button" aria-label="Dismiss" onClick={() => setMessage(null)}><X size={14} /></button>
          </div>
        )}
      </div>
      <main ref={workspace} className="workspace">
        <Sheet doc={doc} onError={setMessage} />
      </main>
      <footer className="footer">
        Made with <span role="img" aria-label="love">❤️</span> by{' '}
        <a href="https://github.com/rajbos" target="_blank" rel="noopener noreferrer">Rob Bos</a>
        {' · '}
        <a href="https://github.com/rajbos/Resume-Creator" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
      </footer>
    </AppContext.Provider>
  )
}

function hasStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}
