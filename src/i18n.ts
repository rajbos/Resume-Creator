import type { ContactIcon, SectionType } from './model'

export const languages = { en: 'English', nl: 'Nederlands' } as const
export type Language = keyof typeof languages

export const LANGUAGE_KEY = 'resume-creator:language'

const isLanguage = (value: unknown): value is Language => typeof value === 'string' && Object.hasOwn(languages, value)

/** The visitor's own choice wins, then the first browser language we support, then English. */
export function detectLanguage(storage: Storage, preferred: readonly string[]): Language {
  try {
    const chosen = storage.getItem(LANGUAGE_KEY)
    if (isLanguage(chosen)) return chosen
  } catch {
    // Storage is blocked; fall back to the browser setting.
  }
  return preferred.map((tag) => tag.toLowerCase().split('-')[0]).find(isLanguage) ?? 'en'
}

export function rememberLanguage(storage: Storage, language: Language) {
  try {
    storage.setItem(LANGUAGE_KEY, language)
  } catch {
    // The choice then lasts until the page is reloaded.
  }
}

const en = {
  language: 'Language',
  filePrefix: 'Resume',
  save: {
    sample: 'Example data',
    saving: 'Saving…',
    saved: 'Saved in this browser',
    failed: 'Not saved: storage is full or blocked',
  },
  undo: 'Undo',
  redo: 'Redo',
  loadExample: 'Load example',
  importJson: 'Import JSON',
  exportJson: 'Export JSON',
  savePdf: 'Save as PDF',
  savePdfHint: 'Choose "Save as PDF" in the print window',
  dismiss: 'Dismiss',
  madeWith: 'Made with',
  love: 'love',
  by: 'by',
  source: 'Source on GitHub',

  exampleLoaded: 'Example data loaded. Use Undo to go back.',
  imported: (file: string) => `Imported ${file}. Use Undo to go back.`,
  importErrors: {
    json: () => 'This file is not valid JSON.',
    format: (where: string) => `This is not a Resume Creator file${where && ` (at ${where})`}.`,
    size: () => 'This file is too large to be a resume.',
    unreadable: () => 'This file could not be read.',
  },
  storageProblems: {
    blocked: () => 'This browser blocks local storage. Export to JSON to keep your work.',
    unreadable: (key: string) => `Your saved resume could not be read. A copy is kept in local storage as "${key}".`,
  },
  photoError: 'That image could not be read. Try a JPG or PNG.',

  formatting: 'Text formatting',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  link: 'Link',
  bulletList: 'Bullet list',
  numberedList: 'Numbered list',
  clearFormatting: 'Clear formatting',
  linkAddress: 'Link address',
  linkPlaceholder: 'example.com (empty removes)',
  apply: 'Apply',
  design: 'Design',
  font: 'Font',
  textSize: 'Text size',
  spacing: 'Spacing',
  compact: 'Compact',
  normal: 'Normal',
  roomy: 'Roomy',
  custom: 'Custom',
  sidebarPosition: 'Sidebar position',
  sidebarLeft: 'Sidebar left',
  sidebarRight: 'Sidebar right',
  colour: (value: string) => `Colour ${value}`,
  customColour: 'Custom colour',

  page: (n: number) => `Page ${n}`,
  name: 'Name',
  namePlaceholder: 'Your name',
  headline: 'Headline',
  headlinePlaceholder: 'Headline (optional)',
  addPhoto: 'Add photo',
  changePhoto: 'Change photo',
  removePhoto: 'Remove photo',
  addBlock: 'Add block',
  sections: {
    text: 'Text',
    entries: 'Experience / education',
    contact: 'Personal details',
    list: 'Bullet list',
    skills: 'Skills with level',
  } satisfies Record<SectionType, string>,

  block: 'block',
  item: 'item',
  blockTitle: 'Block title',
  blockText: (name: string) => `${name} text`,
  textPlaceholder: 'Write something…',
  drag: (name: string) => `Drag ${name}`,
  move: (name: string) => `Move ${name}`,
  moveUp: (name: string) => `Move ${name} up`,
  moveDown: (name: string) => `Move ${name} down`,
  moveColumn: (name: string) => `Move ${name} to the other column`,
  addItem: (name: string) => `Add item to ${name}`,
  remove: (name: string) => `Delete ${name}`,
  title: 'Title',
  subtitle: 'Subtitle',
  subtitlePlaceholder: 'Organisation, place',
  period: 'Period',
  periodPlaceholder: 'From – to',
  description: 'Description',
  addDescription: 'Add description',
  detail: 'Detail',
  listItem: 'List item',
  skill: 'Skill',
  level: (n: number) => `Level ${n} of 5`,
  setLevel: (n: number) => `Set level ${n}`,
  icon: 'Icon',
  changeIcon: 'Change icon',
  icons: {
    person: 'person',
    email: 'email',
    phone: 'phone',
    home: 'home',
    birthday: 'birthday',
    car: 'car',
    linkedin: 'LinkedIn',
    link: 'link',
  } satisfies Record<ContactIcon, string>,
}

export type Strings = typeof en

const nl: Strings = {
  language: 'Taal',
  filePrefix: 'CV',
  save: {
    sample: 'Voorbeeldgegevens',
    saving: 'Opslaan…',
    saved: 'Opgeslagen in deze browser',
    failed: 'Niet opgeslagen: de opslag is vol of geblokkeerd',
  },
  undo: 'Ongedaan maken',
  redo: 'Opnieuw',
  loadExample: 'Voorbeeld laden',
  importJson: 'JSON importeren',
  exportJson: 'JSON exporteren',
  savePdf: 'Opslaan als pdf',
  savePdfHint: 'Kies "Opslaan als pdf" in het afdrukvenster',
  dismiss: 'Sluiten',
  madeWith: 'Gemaakt met',
  love: 'liefde',
  by: 'door',
  source: 'Broncode op GitHub',

  exampleLoaded: 'Voorbeeld geladen. Gebruik Ongedaan maken om terug te gaan.',
  imported: (file) => `${file} is geïmporteerd. Gebruik Ongedaan maken om terug te gaan.`,
  importErrors: {
    json: () => 'Dit bestand is geen geldige JSON.',
    format: (where) => `Dit is geen bestand van Resume Creator${where && ` (bij ${where})`}.`,
    size: () => 'Dit bestand is te groot voor een cv.',
    unreadable: () => 'Dit bestand kon niet worden gelezen.',
  },
  storageProblems: {
    blocked: () => 'Deze browser blokkeert lokale opslag. Exporteer naar JSON om je werk te bewaren.',
    unreadable: (key) => `Je opgeslagen cv kon niet worden gelezen. Er staat een kopie in de lokale opslag onder "${key}".`,
  },
  photoError: 'Die afbeelding kon niet worden gelezen. Probeer een JPG of PNG.',

  formatting: 'Tekstopmaak',
  bold: 'Vet',
  italic: 'Cursief',
  underline: 'Onderstrepen',
  strike: 'Doorhalen',
  link: 'Link',
  bulletList: 'Opsomming',
  numberedList: 'Genummerde lijst',
  clearFormatting: 'Opmaak wissen',
  linkAddress: 'Linkadres',
  linkPlaceholder: 'example.com (leeg verwijdert)',
  apply: 'Toepassen',
  design: 'Vormgeving',
  font: 'Lettertype',
  textSize: 'Tekstgrootte',
  spacing: 'Witruimte',
  compact: 'Compact',
  normal: 'Normaal',
  roomy: 'Ruim',
  custom: 'Aangepast',
  sidebarPosition: 'Plaats van de zijbalk',
  sidebarLeft: 'Zijbalk links',
  sidebarRight: 'Zijbalk rechts',
  colour: (value) => `Kleur ${value}`,
  customColour: 'Eigen kleur',

  page: (n) => `Pagina ${n}`,
  name: 'Naam',
  namePlaceholder: 'Je naam',
  headline: 'Ondertitel',
  headlinePlaceholder: 'Ondertitel (optioneel)',
  addPhoto: 'Foto toevoegen',
  changePhoto: 'Foto wijzigen',
  removePhoto: 'Foto verwijderen',
  addBlock: 'Blok toevoegen',
  sections: {
    text: 'Tekst',
    entries: 'Werkervaring / opleiding',
    contact: 'Personalia',
    list: 'Opsomming',
    skills: 'Vaardigheden met niveau',
  },

  block: 'blok',
  item: 'onderdeel',
  blockTitle: 'Bloktitel',
  blockText: (name) => `Tekst van ${name}`,
  textPlaceholder: 'Schrijf iets…',
  drag: (name) => `${name} verslepen`,
  move: (name) => `${name} verplaatsen`,
  moveUp: (name) => `${name} omhoog`,
  moveDown: (name) => `${name} omlaag`,
  moveColumn: (name) => `${name} naar de andere kolom`,
  addItem: (name) => `Onderdeel toevoegen aan ${name}`,
  remove: (name) => `${name} verwijderen`,
  title: 'Titel',
  subtitle: 'Tweede regel',
  subtitlePlaceholder: 'Organisatie, plaats',
  period: 'Periode',
  periodPlaceholder: 'Van – tot',
  description: 'Beschrijving',
  addDescription: 'Beschrijving toevoegen',
  detail: 'Gegeven',
  listItem: 'Punt',
  skill: 'Vaardigheid',
  level: (n) => `Niveau ${n} van 5`,
  setLevel: (n) => `Niveau ${n} instellen`,
  icon: 'Pictogram',
  changeIcon: 'Pictogram wijzigen',
  icons: {
    person: 'persoon',
    email: 'e-mail',
    phone: 'telefoon',
    home: 'huis',
    birthday: 'verjaardag',
    car: 'auto',
    linkedin: 'LinkedIn',
    link: 'link',
  },
}

export const strings: Record<Language, Strings> = { en, nl }
