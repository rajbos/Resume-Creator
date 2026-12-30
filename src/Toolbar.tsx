import { useEditorState, type Editor } from '@tiptap/react'
import { Bold, Italic, Link, List, ListOrdered, RemoveFormatting, Strikethrough, Underline } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Update } from './context'
import { fonts, normalizeUrl, type ResumeDocument } from './model'

const presets = ['#1f4380', '#0f766e', '#7c2d4f', '#b45309', '#374151']

export function Toolbar({ editor, doc, update }: { editor: Editor | null; doc: ResumeDocument; update: Update }) {
  const { settings } = doc
  const set = (patch: Partial<ResumeDocument['settings']>, key: string) =>
    update((d) => { Object.assign(d.settings, patch) }, `settings:${key}`)
  return (
    <div className="toolbar">
      <FormatButtons editor={editor} />
      <div className="group" role="group" aria-label="Design">
        <select aria-label="Font" value={settings.font} onChange={(e) => set({ font: e.target.value as keyof typeof fonts }, 'font')}>
          {Object.entries(fonts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label="Text size" value={settings.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) }, 'size')}>
          {[...new Set([8, 8.5, 9, 9.5, 10, 10.5, 11, settings.fontSize])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n} pt</option>)}
        </select>
        <select aria-label="Spacing" value={settings.spacing} onChange={(e) => set({ spacing: Number(e.target.value) }, 'spacing')}>
          <option value={0.7}>Compact</option>
          <option value={1}>Normal</option>
          <option value={1.35}>Roomy</option>
          {![0.7, 1, 1.35].includes(settings.spacing) && <option value={settings.spacing}>Custom</option>}
        </select>
        <select aria-label="Sidebar position" value={settings.sidebar} onChange={(e) => set({ sidebar: e.target.value as 'left' | 'right' }, 'sidebar')}>
          <option value="left">Sidebar left</option>
          <option value="right">Sidebar right</option>
        </select>
        {presets.map((color) => (
          <button key={color} type="button" className="swatch" style={{ background: color }} aria-label={`Colour ${color}`} aria-pressed={settings.accent === color} onClick={() => set({ accent: color }, 'accent')} />
        ))}
        <input type="color" aria-label="Custom colour" title="Custom colour" value={settings.accent} onChange={(e) => set({ accent: e.target.value }, 'accent')} />
      </div>
    </div>
  )
}

function FormatButtons({ editor }: { editor: Editor | null }) {
  const [linking, setLinking] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const state = useEditorState({
    editor,
    selector: ({ editor }) => editor && !editor.isDestroyed
      ? {
          bold: editor.isActive('bold'),
          italic: editor.isActive('italic'),
          underline: editor.isActive('underline'),
          strike: editor.isActive('strike'),
          link: editor.isActive('link'),
          bulletList: editor.isActive('bulletList'),
          orderedList: editor.isActive('orderedList'),
          hasLists: 'bulletList' in editor.schema.nodes,
        }
      : null,
  })

  const button = (label: string, icon: ReactNode, active: boolean | undefined, run: (e: Editor) => void, enabled = true) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={!!active}
      disabled={!state || !enabled}
      onMouseDown={(e) => e.preventDefault()} // Keep the text selection.
      onClick={() => editor && run(editor)}
    >
      {icon}
    </button>
  )

  const applyLink = () => {
    if (!editor || linking === null) return
    const chain = editor.chain().focus().extendMarkRange('link')
    if (!linking.trim()) chain.unsetLink().run()
    else {
      const href = normalizeUrl(linking)
      if (!href) return setInvalid(true)
      if (editor.state.selection.empty && !editor.isActive('link'))
        chain.insertContent({ type: 'text', text: linking.trim(), marks: [{ type: 'link', attrs: { href } }] }).run()
      else chain.setLink({ href }).run()
    }
    setLinking(null)
  }

  return (
    <div className="group" role="group" aria-label="Text formatting">
      {button('Bold', <Bold size={16} />, state?.bold, (e) => e.chain().focus().toggleBold().run())}
      {button('Italic', <Italic size={16} />, state?.italic, (e) => e.chain().focus().toggleItalic().run())}
      {button('Underline', <Underline size={16} />, state?.underline, (e) => e.chain().focus().toggleUnderline().run())}
      {button('Strikethrough', <Strikethrough size={16} />, state?.strike, (e) => e.chain().focus().toggleStrike().run())}
      {button('Link', <Link size={16} />, state?.link, (e) => {
        setInvalid(false)
        setLinking(linking === null ? (e.getAttributes('link').href ?? '') : null)
      })}
      {button('Bullet list', <List size={16} />, state?.bulletList, (e) => e.chain().focus().toggleBulletList().run(), state?.hasLists)}
      {button('Numbered list', <ListOrdered size={16} />, state?.orderedList, (e) => e.chain().focus().toggleOrderedList().run(), state?.hasLists)}
      {button('Clear formatting', <RemoveFormatting size={16} />, false, (e) => e.chain().focus().unsetAllMarks().run())}
      {linking !== null && state && (
        <form className="link-form" onSubmit={(e) => { e.preventDefault(); applyLink() }}>
          <input
            autoFocus
            aria-label="Link address"
            aria-invalid={invalid}
            placeholder="example.com (empty removes)"
            value={linking}
            onChange={(e) => { setLinking(e.target.value); setInvalid(false) }}
            onKeyDown={(e) => e.key === 'Escape' && setLinking(null)}
          />
          <button type="submit">Apply</button>
        </form>
      )}
    </div>
  )
}
