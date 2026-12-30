import { beforeEach, describe, expect, it } from 'vitest'
import { fileBaseName } from '../src/files'
import { createHistory, record, redo, undo } from '../src/history'
import { sampleDocument } from '../src/sample'
import { BACKUP_KEY, loadDocument, saveDocument, STORAGE_KEY } from '../src/storage'

describe('history', () => {
  it('undoes and redoes', () => {
    const h = record(record(createHistory('a'), 'b', undefined, 1), 'c', undefined, 2)
    expect(undo(h).present).toBe('b')
    expect(redo(undo(h)).present).toBe('c')
    expect(undo(createHistory('a')).present).toBe('a')
  })
  it('groups quick typing in one field, but not across fields or pauses', () => {
    let h = createHistory('')
    h = record(h, 'a', 'x', 1000)
    h = record(h, 'ab', 'x', 1100)
    expect(h.past).toHaveLength(1)
    h = record(h, 'ab!', 'y', 1200)
    h = record(h, 'ab!!', 'y', 9000)
    expect(h.past).toHaveLength(3)
  })
  it('starts a new step after an undo', () => {
    let h = record(record(createHistory(''), 'a', 'x', 1000), 'b', 'y', 1100)
    h = record(undo(h), 'c', 'x', 1200)
    expect(undo(h).present).toBe('a')
  })
})

describe('storage', () => {
  beforeEach(() => localStorage.clear())
  it('starts with the sample and reloads what was saved', () => {
    expect(loadDocument(localStorage, 'en').doc).toEqual(sampleDocument())
    const doc = sampleDocument()
    doc.header.name = 'Someone Else'
    expect(saveDocument(localStorage, doc)).toBe(true)
    expect(loadDocument(localStorage, 'en')).toEqual({ doc })
  })
  it('keeps a copy of unreadable data', () => {
    localStorage.setItem(STORAGE_KEY, '{oops')
    expect(loadDocument(localStorage, 'en').problem).toBeTruthy()
    expect(localStorage.getItem(BACKUP_KEY)).toBe('{oops')
  })
  it('reports a full or blocked storage', () => {
    const blocked = { getItem() { throw new Error() }, setItem() { throw new Error() } } as unknown as Storage
    expect(saveDocument(blocked, sampleDocument())).toBe(false)
    expect(loadDocument(blocked, 'en').problem).toBeTruthy()
  })
})

it('makes safe file names', () => {
  const doc = sampleDocument()
  expect(fileBaseName(doc, 'Resume')).toBe('Resume-Alex-Voorbeeld')
  doc.header.name = ' ../ '
  expect(fileBaseName(doc, 'Resume')).toBe('Resume')
})
