import { closestCorners, DndContext, KeyboardSensor, PointerSensor, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Camera, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useApp } from './context'
import { PlainText } from './fields'
import { readPhoto } from './files'
import { fonts, newSection, sectionLabels, type Column, type ResumeDocument, type SectionType } from './model'
import { SectionBlock } from './SectionBlock'
import { usePagination } from './usePagination'

/** Black or white, whichever reads best on the accent colour. */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#111111' : '#ffffff'
}

/** Moves a section to a column, before the given section or at the end. */
function moveSection(doc: ResumeDocument, id: string, column: Column, beforeId?: string) {
  const from = doc.sections.findIndex((s) => s.id === id)
  if (from < 0) return
  const [section] = doc.sections.splice(from, 1)
  section.column = column
  const to = beforeId ? doc.sections.findIndex((s) => s.id === beforeId) : -1
  doc.sections.splice(to < 0 ? doc.sections.length : to, 0, section)
}

export function Sheet({ doc, onError }: { doc: ResumeDocument; onError: (message: string) => void }) {
  const { update, zoom } = useApp()
  const sheet = useRef<HTMLDivElement>(null)
  const pages = usePagination(sheet, doc)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const { settings } = doc
  const inColumn = (column: Column) => doc.sections.filter((s) => s.column === column)

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || over.id === active.id) return
    const id = String(active.id)
    const target = doc.sections.find((s) => s.id === over.id)
    const moving = doc.sections.find((s) => s.id === id)
    if (!moving) return
    if (!target) return update((d) => moveSection(d, id, over.id === 'column-side' ? 'side' : 'main'))
    const siblings = inColumn(target.column)
    const index = siblings.indexOf(target)
    // Dragging down within a column drops after the target, as the preview shows.
    const after = moving.column === target.column && siblings.indexOf(moving) < index
    update((d) => moveSection(d, id, target.column, after ? siblings[index + 1]?.id : target.id))
  }

  const column = (name: Column) => {
    const sections = inColumn(name)
    return (
      <ColumnArea name={name} ids={sections.map((s) => s.id)}>
        {name === 'side' && <Header doc={doc} onError={onError} />}
        {sections.map((section, i) => (
          <SectionBlock
            key={section.id}
            section={section}
            isFirst={i === 0}
            isLast={i === sections.length - 1}
            onMove={(delta) => update((d) =>
              moveSection(d, section.id, name, delta < 0 ? sections[i - 1].id : sections[i + 2]?.id))}
            onSwitchColumn={() => update((d) => moveSection(d, section.id, name === 'side' ? 'main' : 'side'))}
          />
        ))}
        <AddBlock column={name} />
      </ColumnArea>
    )
  }

  const style = {
    zoom,
    '--accent': settings.accent,
    '--on-accent': textOn(settings.accent),
    '--font': `'${fonts[settings.font]}', sans-serif`,
    '--size': `${settings.fontSize}pt`,
    '--space': settings.spacing,
    '--pages': pages,
  } as CSSProperties

  return (
    <div ref={sheet} className={`sheet sidebar-${settings.sidebar}`} style={style} data-pages={pages}>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        {column('side')}
        {column('main')}
      </DndContext>
      {Array.from({ length: pages - 1 }, (_, i) => (
        <div key={i} className="page-edge" style={{ top: `${(i + 1) * 297}mm` }}><span>Page {i + 2}</span></div>
      ))}
    </div>
  )
}

function ColumnArea({ name, ids, children }: { name: Column; ids: string[]; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: `column-${name}` })
  return (
    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
      <div ref={setNodeRef} className={`column column-${name}`} data-column={name}>{children}</div>
    </SortableContext>
  )
}

function Header({ doc, onError }: { doc: ResumeDocument; onError: (message: string) => void }) {
  const { update } = useApp()
  const { name, headline, photo } = doc.header
  const input = useRef<HTMLInputElement>(null)
  const initials = name.split(/\s+/).filter(Boolean).map((w) => [...w][0]).slice(0, 2).join('').toUpperCase()
  return (
    <header className="unit head" data-unit>
      <div className="head-band">
        <h1><PlainText value={name} label="Name" placeholder="Your name" onChange={(v) => update((d) => { d.header.name = v }, 'name')} /></h1>
        <PlainText className="headline" value={headline} label="Headline" placeholder="Headline (optional)" onChange={(v) => update((d) => { d.header.headline = v }, 'headline')} />
      </div>
      <div className="photo">
        <button type="button" className="photo-button" aria-label={photo ? 'Change photo' : 'Add photo'} onClick={() => input.current?.click()}>
          {photo ? <img src={photo} alt="" /> : <span className="initials">{initials}</span>}
          <span className="photo-hint"><Camera size={20} /></span>
        </button>
        {photo && (
          <button type="button" className="photo-remove" aria-label="Remove photo" title="Remove photo" onClick={() => update((d) => { d.header.photo = null })}>
            <Trash2 size={14} />
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          data-testid="photo-input"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            try {
              const data = await readPhoto(file)
              update((d) => { d.header.photo = data })
            } catch {
              onError('That image could not be read. Try a JPG or PNG.')
            }
          }}
        />
      </div>
    </header>
  )
}

function AddBlock({ column }: { column: Column }) {
  const { update } = useApp()
  const [open, setOpen] = useState(false)
  return (
    <div className="add-block" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><Plus size={14} /> Add block</button>
      {open && (
        <div className="add-menu">
          {(Object.keys(sectionLabels) as SectionType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                update((d) => { d.sections.push(newSection(type, column)) })
                setOpen(false)
              }}
            >
              {sectionLabels[type]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
