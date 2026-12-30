import { beforeEach, expect, it } from 'vitest'
import { detectLanguage, rememberLanguage } from '../src/i18n'

beforeEach(() => localStorage.clear())

it.each([
  [['nl-NL', 'en-US'], 'nl'],
  [['NL'], 'nl'],
  [['de-DE', 'nl', 'en'], 'nl'],
  [['en-GB', 'nl'], 'en'],
  [['fr'], 'en'],
  [['toString'], 'en'],
  [[], 'en'],
])('picks a language for %j', (preferred, expected) => {
  expect(detectLanguage(localStorage, preferred)).toBe(expected)
})

it('prefers an earlier choice, unless it is unknown', () => {
  rememberLanguage(localStorage, 'en')
  expect(detectLanguage(localStorage, ['nl'])).toBe('en')
  localStorage.setItem('resume-creator:language', 'xx')
  expect(detectLanguage(localStorage, ['nl'])).toBe('nl')
})
