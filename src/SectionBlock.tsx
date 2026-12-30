import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ArrowDown, ArrowLeftRight, ArrowUp, GripVertical, Plus, Text, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useApp } from './context'
import { PlainText, RichText } from './fields'
import { ContactGlyph } from './icons'
import { contactHref, contactIcons, newItem, type Section, type SectionOf } from './model'

type ItemSection = Exclude<Section, { type: 'text' }>
type Item = ItemSection['items'][number]

function useSortableBlock(id: string) {
  const { zoom } = useApp()
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id })
  return {
    ref: setNodeRef,
    isDragging,
    // dnd-kit measures in viewport px, but the transform is applied inside the zoomed sheet.
    style: { transform: transform ? `translate(${transform.x / zoom}px, ${transform.y / zoom}px)` : undefined, transition },
    handle: (label: string) => (
      <button type="button" className="handle" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={label} title={label}>
        <GripVertical size={14} />
      </button>
    ),
  }
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

function SortableItem({ id, name, onRemove, extra, children }: {
  id: string
  name: string
  onRemove: () => void
  extra?: ReactNode
  children: ReactNode
}) {
  const { ref, style, handle, isDragging } = useSortableBlock(id)
  return (
    <div ref={ref} style={style} className={`unit item ${isDragging ? 'dragging' : ''}`} data-unit>
      <div className="controls item-controls">
        {handle(`Move ${name}`)}
        {extra}
        <IconButton label={`Delete ${name}`} onClick={onRemove}><Trash2 size={14} /></IconButton>
      </div>
      {children}
    </div>
  )
}

/** Moves the caret to an item that React is about to render. */
const focusItem = (id: string, field = '') =>
  requestAnimationFrame(() =>
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"] ${field}[contenteditable]`)?.focus()),
  )

interface SectionProps {
  section: Section
  isFirst: boolean
  isLast: boolean
  onMove: (delta: -1 | 1) => void
  onSwitchColumn: () => void
}

export function SectionBlock({ section, isFirst, isLast, onMove, onSwitchColumn }: SectionProps) {
  const { update } = useApp()
  const { ref, style, handle, isDragging } = useSortableBlock(section.id)
  const name = section.title || 'block'

  const edit = (recipe: (draft: Section) => void, key?: string) =>
    update((doc) => {
      const draft = doc.sections.find((s) => s.id === section.id)
      if (draft) recipe(draft)
    }, key && `${section.id}:${key}`)

  const addItem = (after?: string) => {
    if (section.type === 'text') return
    const item = newItem(section.type)
    edit((draft) => {
      const items = (draft as ItemSection).items as Item[]
      const index = after ? items.findIndex((i) => i.id === after) + 1 : items.length
      items.splice(index, 0, item)
    })
    focusItem(item.id)
  }

  return (
    <section ref={ref} style={style} className={`block block-${section.type} ${isDragging ? 'dragging' : ''}`} aria-label={name}>
      <div className="controls block-controls">
        {handle(`Drag ${name}`)}
        <IconButton label={`Move ${name} up`} onClick={() => onMove(-1)} disabled={isFirst}><ArrowUp size={14} /></IconButton>
        <IconButton label={`Move ${name} down`} onClick={() => onMove(1)} disabled={isLast}><ArrowDown size={14} /></IconButton>
        <IconButton label={`Move ${name} to the other column`} onClick={onSwitchColumn}><ArrowLeftRight size={14} /></IconButton>
        {section.type !== 'text' && (
          <IconButton label={`Add item to ${name}`} onClick={() => addItem()}><Plus size={14} /></IconButton>
        )}
        <IconButton
          label={`Delete ${name}`}
          onClick={() => update((doc) => { doc.sections = doc.sections.filter((s) => s.id !== section.id) })}
        >
          <Trash2 size={14} />
        </IconButton>
      </div>
      <h2 className="unit" data-unit data-keep>
        <PlainText
          value={section.title}
          label="Block title"
          placeholder="Block title"
          onChange={(title) => edit((d) => { d.title = title }, 'title')}
        />
      </h2>
      {section.type === 'text' ? (
        <div className="unit" data-unit>
          <RichText
            value={section.html}
            label={`${name} text`}
            placeholder="Write something…"
            onChange={(html) => edit((d) => { (d as SectionOf<'text'>).html = html }, 'html')}
          />
        </div>
      ) : (
        <Items section={section} edit={edit} addItem={addItem} />
      )}
    </section>
  )
}

function Items({ section, edit, addItem }: {
  section: ItemSection
  edit: (recipe: (draft: Section) => void, key?: string) => void
  addItem: (after?: string) => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const items = section.items as Item[]
  // An empty description takes no room, so the page looks as it prints. It opens on request.
  const [describing, setDescribing] = useState<string | null>(null)
  const remove = (id: string) => edit((d) => {
    const draft = d as ItemSection
    draft.items = (draft.items as Item[]).filter((i) => i.id !== id) as typeof draft.items
  })
  const patch = (id: string, key: string, value: string | number) => edit((d) => {
    const item = ((d as ItemSection).items as Item[]).find((i) => i.id === id)
    if (item) Object.assign(item, { [key]: value })
  }, `${id}:${key}`)

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || over.id === active.id) return
        edit((d) => {
          const draft = d as ItemSection
          const list = draft.items as Item[]
          const from = list.findIndex((i) => i.id === active.id)
          const to = list.findIndex((i) => i.id === over.id)
          draft.items = arrayMove(list, from, to) as typeof draft.items
        })
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map((item) => (
          <SortableItem
            key={item.id}
            id={item.id}
            name="item"
            onRemove={() => remove(item.id)}
            extra={'period' in item && !item.html && (
              <IconButton
                label="Add description"
                onClick={() => {
                  setDescribing(item.id)
                  focusItem(item.id, '.entry-text ')
                }}
              >
                <Text size={14} />
              </IconButton>
            )}
          >
            <div data-item={item.id} className={`${section.type}-item`}>
              <ItemFields section={section} item={item} patch={(key, value) => patch(item.id, key, value)} onEnter={() => addItem(item.id)} describing={describing === item.id} />
            </div>
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  )
}

function ItemFields({ section, item, patch, onEnter, describing }: {
  section: ItemSection
  item: Item
  patch: (key: string, value: string | number) => void
  onEnter: () => void
  describing: boolean
}) {
  switch (section.type) {
    case 'entries': {
      const entry = item as SectionOf<'entries'>['items'][number]
      return (
        <>
          <RichText line className="entry-title" value={entry.title} label="Title" placeholder="Title" onChange={(v) => patch('title', v)} />
          <PlainText className="entry-period" value={entry.period} label="Period" placeholder="From – to" onChange={(v) => patch('period', v)} />
          <RichText line className="entry-subtitle" value={entry.subtitle} label="Subtitle" placeholder="Organisation, place" onChange={(v) => patch('subtitle', v)} />
          {(entry.html || describing) && (
            <RichText className="entry-text" value={entry.html} label="Description" placeholder="Description" onChange={(v) => patch('html', v)} />
          )}
        </>
      )
    }
    case 'contact': {
      const contact = item as SectionOf<'contact'>['items'][number]
      const href = contactHref(contact.icon, contact.text)
      return (
        <>
          <span className="contact-icon">
            <ContactGlyph icon={contact.icon} />
            <select aria-label="Icon" title="Change icon" value={contact.icon} onChange={(e) => patch('icon', e.target.value)}>
              {contactIcons.map((icon) => <option key={icon}>{icon}</option>)}
            </select>
          </span>
          <PlainText className={href ? 'screen-only' : ''} value={contact.text} label="Detail" placeholder="Detail" onChange={(v) => patch('text', v)} onEnter={onEnter} />
          {href && <a className="print-only" href={href}>{contact.text}</a>}
        </>
      )
    }
    case 'list': {
      const entry = item as SectionOf<'list'>['items'][number]
      return <RichText line value={entry.html} label="List item" placeholder="List item" onChange={(v) => patch('html', v)} onEnter={onEnter} />
    }
    case 'skills': {
      const skill = item as SectionOf<'skills'>['items'][number]
      return (
        <>
          <RichText line value={skill.html} label="Skill" placeholder="Skill" onChange={(v) => patch('html', v)} onEnter={onEnter} />
          <span className="level" role="group" aria-label={`Level ${skill.level} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={n <= skill.level ? 'on' : ''}
                aria-label={`Set level ${n}`}
                aria-pressed={n === skill.level}
                onClick={() => patch('level', n === skill.level ? n - 1 : n)}
              />
            ))}
          </span>
        </>
      )
    }
  }
}
