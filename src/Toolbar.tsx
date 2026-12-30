import { useEditorState, type Editor } from '@tiptap/react'
import { Bold, Italic, Link, List, ListOrdered, RemoveFormatting, Strikethrough, Underline } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Update } from './context'
import type { Strings } from './i18n'
import { fonts, normalizeUrl, type ResumeDocument } from './model'

const presets = ['#1f4380', '#0f766e', '#7c2d4f', '#b45309', '#374151']

export function Toolbar({ editor, doc, update, t }: { editor: Editor | null; doc: ResumeDocument; update: Update; t: Strings }) {
  const { settings } = doc
  const set = (patch: Partial<ResumeDocument['settings']>, key: string) =>
    update((d) => { Object.assign(d.settings, patch) }, `settings:${key}`)
  return (
    <div className="toolbar">
      <FormatButtons editor={editor} t={t} />
      <div className="group" role="group" aria-label={t.design}>
        <select aria-label={t.font} value={settings.font} onChange={(e) => set({ font: e.target.value as keyof typeof fonts }, 'font')}>
          {Object.entries(fonts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label={t.textSize} value={settings.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) }, 'size')}>
          {[...new Set([8, 8.5, 9, 9.5, 10, 10.5, 11, settings.fontSize])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n} pt</option>)}
        </select>
        <select aria-label={t.spacing} value={settings.spacing} onChange={(e) => set({ spacing: Number(e.target.value) }, 'spacing')}>
          <option value={0.7}>{t.compact}</option>
          <option value={1}>{t.normal}</option>
          <option value={1.35}>{t.roomy}</option>
          {![0.7, 1, 1.35].includes(settings.spacing) && <option value={settings.spacing}>{t.custom}</option>}
        </select>
        <select aria-label={t.sidebarPosition} value={settings.sidebar} onChange={(e) => set({ sidebar: e.target.value as 'left' | 'right' }, 'sidebar')}>
          <option value="left">{t.sidebarLeft}</option>
          <option value="right">{t.sidebarRight}</option>
        </select>
        {presets.map((color) => (
          <button key={color} type="button" className="swatch" style={{ background: color }} aria-label={t.colour(color)} aria-pressed={settings.accent === color} onClick={() => set({ accent: color }, 'accent')} />
        ))}
        <input type="color" aria-label={t.customColour} title={t.customColour} value={settings.accent} onChange={(e) => set({ accent: e.target.value }, 'accent')} />
      </div>
    </div>
  )
}

function FormatButtons({ editor, t }: { editor: Editor | null; t: Strings }) {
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
    <div className="group" role="group" aria-label={t.formatting}>
      {button(t.bold, <Bold size={16} />, state?.bold, (e) => e.chain().focus().toggleBold().run())}
      {button(t.italic, <Italic size={16} />, state?.italic, (e) => e.chain().focus().toggleItalic().run())}
      {button(t.underline, <Underline size={16} />, state?.underline, (e) => e.chain().focus().toggleUnderline().run())}
      {button(t.strike, <Strikethrough size={16} />, state?.strike, (e) => e.chain().focus().toggleStrike().run())}
      {button(t.link, <Link size={16} />, state?.link, (e) => {
        setInvalid(false)
        setLinking(linking === null ? (e.getAttributes('link').href ?? '') : null)
      })}
      {button(t.bulletList, <List size={16} />, state?.bulletList, (e) => e.chain().focus().toggleBulletList().run(), state?.hasLists)}
      {button(t.numberedList, <ListOrdered size={16} />, state?.orderedList, (e) => e.chain().focus().toggleOrderedList().run(), state?.hasLists)}
      {button(t.clearFormatting, <RemoveFormatting size={16} />, false, (e) => e.chain().focus().unsetAllMarks().run())}
      {linking !== null && state && (
        <form className="link-form" onSubmit={(e) => { e.preventDefault(); applyLink() }}>
          <input
            autoFocus
            aria-label={t.linkAddress}
            aria-invalid={invalid}
            placeholder={t.linkPlaceholder}
            value={linking}
            onChange={(e) => { setLinking(e.target.value); setInvalid(false) }}
            onKeyDown={(e) => e.key === 'Escape' && setLinking(null)}
          />
          <button type="submit">{t.apply}</button>
        </form>
      )}
    </div>
  )
}
