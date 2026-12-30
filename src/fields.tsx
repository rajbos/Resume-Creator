import Document from '@tiptap/extension-document'
import Placeholder from '@tiptap/extension-placeholder'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useApp } from './context'

const link = {
  openOnClick: false,
  autolink: true,
  defaultProtocol: 'https',
  protocols: ['mailto'],
  HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
}
// Undo is handled for the whole document, not per field.
const shared = {
  link, undoRedo: false, trailingNode: false, heading: false, codeBlock: false, code: false,
  blockquote: false, horizontalRule: false,
} as const
const blockKit = StarterKit.configure(shared)
const lineKit = StarterKit.configure({
  ...shared, document: false, hardBreak: false, bulletList: false, orderedList: false, listItem: false, listKeymap: false,
})
const LineDocument = Document.extend({ content: 'paragraph' })

interface FieldProps {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  className?: string
  onEnter?: () => void
}

/** Rich text. With `line` it is a single paragraph: bold, italic and links, but no lists. */
export function RichText({ value, onChange, label, placeholder, className = '', line = false, onEnter }: FieldProps & { line?: boolean }) {
  const { setActiveEditor } = useApp()
  const emitted = useRef(value)
  const callbacks = useRef({ onChange, onEnter })
  useLayoutEffect(() => {
    callbacks.current = { onChange, onEnter }
  })

  const editor = useEditor({
    extensions: [...(line ? [lineKit, LineDocument] : [blockKit]), Placeholder.configure({ placeholder })],
    content: value,
    editorProps: {
      attributes: { 'aria-label': label, role: 'textbox', 'aria-multiline': String(!line) },
      handleKeyDown: (_view, event) => {
        if (!line || event.key !== 'Enter' || event.isComposing) return false
        callbacks.current.onEnter?.()
        return true
      },
    },
    onFocus: ({ editor }) => setActiveEditor(editor),
    onUpdate: ({ editor }) => {
      const html = editor.isEmpty ? '' : editor.getHTML()
      emitted.current = html
      callbacks.current.onChange(html)
    },
  })

  // Undo, import and other tabs change the value from outside.
  useEffect(() => {
    if (value === emitted.current) return
    emitted.current = value
    editor.commands.setContent(value, { emitUpdate: false })
  }, [value, editor])

  useEffect(() => () => setActiveEditor((active) => (active === editor ? null : active)), [editor, setActiveEditor])

  return <EditorContent editor={editor} className={`rich ${value ? '' : 'is-empty'} ${className}`} />
}

/** Unformatted single-line text, edited in place. */
export function PlainText({ value, onChange, label, placeholder, className = '', onEnter }: FieldProps) {
  const { setActiveEditor } = useApp()
  const ref = useRef<HTMLSpanElement>(null)
  // React must not own the text, or the caret would jump on every keystroke.
  useLayoutEffect(() => {
    if (ref.current && ref.current.textContent !== value) ref.current.textContent = value
  }, [value])
  return (
    <span
      ref={ref}
      className={`plain ${value ? '' : 'is-empty'} ${className}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      tabIndex={0}
      aria-label={label}
      data-placeholder={placeholder}
      onFocus={() => setActiveEditor(null)}
      onInput={(event) => onChange((event.currentTarget.textContent ?? '').replace(/\s*\n\s*/g, ' '))}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
        event.preventDefault()
        onEnter?.()
      }}
    />
  )
}
