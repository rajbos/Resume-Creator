import { describe, expect, it } from 'vitest'
import { contactHref, newSection, normalizeUrl, parseDocument, sectionLabels, type SectionType } from '../src/model'
import { sampleDocument } from '../src/sample'

const change = (patch: (doc: any) => void) => {
  const doc = structuredClone(sampleDocument()) as any
  patch(doc)
  return JSON.stringify(doc)
}

describe('parseDocument', () => {
  it('round-trips the sample', () => {
    expect(parseDocument(JSON.stringify(sampleDocument()))).toEqual(sampleDocument())
  })
  it('accepts every kind of new block', () => {
    const types = Object.keys(sectionLabels) as SectionType[]
    const json = change((d) => { d.sections = types.map((t) => newSection(t, 'main')) })
    expect(parseDocument(json).sections.map((s) => s.type)).toEqual(types)
  })
  it.each([
    ['broken JSON', '{', /not valid JSON/],
    ['another app', '{"name":"x"}', /not a Resume Creator file/],
    ['a newer version', change((d) => { d.version = 2 }), /version/],
    ['a remote photo', change((d) => { d.header.photo = 'https://example.com/x.png' }), /photo/],
    ['an SVG photo', change((d) => { d.header.photo = 'data:image/svg+xml;base64,AAAA' }), /photo/],
    ['CSS in the colour', change((d) => { d.settings.accent = 'red;}' }), /accent/],
  ])('rejects %s', (_name, json, message) => {
    expect(() => parseDocument(json)).toThrow(message)
  })
  it('repairs duplicate ids', () => {
    const doc = parseDocument(change((d) => { d.sections[1].id = d.sections[0].id }))
    expect(new Set(doc.sections.map((s) => s.id)).size).toBe(doc.sections.length)
  })
})

describe('links', () => {
  it.each([
    ['example.com/a', 'https://example.com/a'],
    ['http://example.com', 'http://example.com'],
    ['me@example.com', 'mailto:me@example.com'],
    ['javascript:alert(1)', undefined],
    ['data:text/html,x', undefined],
    ['two words', undefined],
    ['', undefined],
  ])('normalizes %s', (input, expected) => expect(normalizeUrl(input)).toBe(expected))
  it('links contact lines only when they fit the icon', () => {
    expect(contactHref('email', 'a@example.com')).toBe('mailto:a@example.com')
    expect(contactHref('phone', '+1 (202) 555-0123')).toBe('tel:+12025550123')
    expect(contactHref('home', 'example.com')).toBeUndefined()
  })
})
