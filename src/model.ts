import { z } from 'zod'

// zod's faster mode uses eval, which the Content Security Policy forbids.
z.config({ jitless: true })

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const id = z.string().min(1).max(64).default(newId)
const plain = z.string().max(1_000).default('')
const rich = z.string().max(50_000).default('') // HTML; the editor schema drops anything it doesn't know.

export const contactIcons = ['person', 'email', 'phone', 'home', 'birthday', 'car', 'linkedin', 'link'] as const
export type ContactIcon = (typeof contactIcons)[number]

const base = { id, title: plain, column: z.enum(['side', 'main']) }

const sectionSchema = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('text'), html: rich }),
  z.object({
    ...base,
    type: z.literal('entries'),
    items: z.array(z.object({ id, title: rich, subtitle: rich, period: plain, html: rich })).max(200),
  }),
  z.object({
    ...base,
    type: z.literal('contact'),
    items: z.array(z.object({ id, icon: z.enum(contactIcons), text: plain })).max(200),
  }),
  z.object({ ...base, type: z.literal('list'), items: z.array(z.object({ id, html: rich })).max(200) }),
  z.object({
    ...base,
    type: z.literal('skills'),
    items: z.array(z.object({ id, html: rich, level: z.number().int().min(0).max(5) })).max(200),
  }),
])

export const fonts = { poppins: 'Poppins', inter: 'Inter', lora: 'Lora' } as const

export const documentSchema = z.object({
  app: z.literal('resume-creator'),
  version: z.literal(1),
  settings: z.object({
    accent: z.string().regex(/^#[0-9a-f]{6}$/i),
    font: z.enum(['poppins', 'inter', 'lora']),
    fontSize: z.number().min(7).max(13),
    spacing: z.number().min(0.5).max(2),
    sidebar: z.enum(['left', 'right']),
  }),
  header: z.object({
    name: plain,
    headline: plain,
    // Raster data URLs only, so an imported file can't make the page load anything.
    photo: z
      .string()
      .max(3_000_000)
      .regex(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i)
      .nullable(),
  }),
  sections: z.array(sectionSchema).max(100),
})

export type ResumeDocument = z.infer<typeof documentSchema>
export type Section = ResumeDocument['sections'][number]
export type SectionType = Section['type']
export type Column = Section['column']
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>

export const sectionLabels: Record<SectionType, string> = {
  text: 'Text',
  entries: 'Experience / education',
  contact: 'Personal details',
  list: 'Bullet list',
  skills: 'Skills with level',
}

export class ImportError extends Error {}

/** Parses untrusted JSON (an imported file or stored data) into a valid document. */
export function parseDocument(json: string): ResumeDocument {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    throw new ImportError('This file is not valid JSON.')
  }
  const result = documentSchema.safeParse(raw)
  if (!result.success) {
    const issue = result.error.issues[0]
    const where = issue.path.length ? ` (at ${issue.path.join('.')})` : ''
    throw new ImportError(`This is not a Resume Creator file${where}.`)
  }
  // Ids are React keys and drag targets, so they must be unique.
  const seen = new Set<string>()
  const unique = (node: { id: string }) => {
    if (seen.has(node.id)) node.id = newId()
    seen.add(node.id)
  }
  for (const section of result.data.sections) {
    unique(section)
    if ('items' in section) section.items.forEach(unique)
  }
  return result.data
}

export function newItem<T extends Exclude<SectionType, 'text'>>(type: T): SectionOf<T>['items'][number] {
  const items = {
    entries: { id: newId(), title: '', subtitle: '', period: '', html: '' },
    contact: { id: newId(), icon: 'link', text: '' },
    list: { id: newId(), html: '' },
    skills: { id: newId(), html: '', level: 3 },
  }
  return items[type] as SectionOf<T>['items'][number]
}

export function newSection(type: SectionType, column: Column): Section {
  const common = { id: newId(), title: '', column }
  if (type === 'text') return { ...common, type, html: '' }
  return { ...common, type, items: [newItem(type)] } as Section
}

/** Turns a contact line into a link for the PDF, when it clearly is one. */
export function contactHref(icon: ContactIcon, text: string): string | undefined {
  const value = text.trim()
  if (icon === 'email' && /^[^\s@]+@[^\s@]+$/.test(value)) return `mailto:${value}`
  if (icon === 'phone' && /^\+?[\d\s()-]{5,}$/.test(value)) return `tel:${value.replace(/[^\d+]/g, '')}`
  if (icon === 'link' || icon === 'linkedin') return normalizeUrl(value)
  return undefined
}

/** Accepts http(s) and mailto links; adds a missing scheme. */
export function normalizeUrl(input: string): string | undefined {
  const value = input.trim()
  if (!value || /\s/.test(value)) return undefined
  if (/^mailto:[^@]+@[^@]+$/i.test(value)) return value
  if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(value)) return `mailto:${value}`
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`
  if (!/^https?:\/\/[^/:]+\.[^/:]+/i.test(url)) return undefined
  return URL.canParse(url) ? url : undefined
}
