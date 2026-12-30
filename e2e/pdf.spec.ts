import { writeFile } from 'node:fs/promises'
import { editor, expect, readPdf, test } from './helpers'

test('prints one A4 page with real text, links and no editing aids', async ({ page }, info) => {
  await page.locator('[data-column=main]').getByRole('button', { name: 'Add block' }).click()
  await page.locator('[data-column=main]').getByRole('button', { name: 'Text', exact: true }).click()
  const { data, pages } = await readPdf(page)
  await writeFile(info.outputPath('one-page.pdf'), data)
  expect(pages).toHaveLength(1)
  expect(pages[0].width).toBeCloseTo(595, -1)
  expect(pages[0].height).toBeCloseTo(842, -1)
  expect(pages[0].text).toContain('Alex Voorbeeld')
  expect(pages[0].text).toContain('messy data into clear answers')
  expect(pages[0].text).not.toMatch(/Add block|Block title|optional|Write something|Export|Example data|Made with/)
  expect(pages[0].links).toEqual(expect.arrayContaining(['mailto:alex@example.com', 'https://example.com/alex']))
  // The app is back to normal afterwards.
  await expect(page.locator('html')).not.toHaveClass(/printing/)
  await expect(page.getByRole('button', { name: 'Save as PDF' })).toBeVisible()
})

test('a long resume breaks into the pages shown on screen, never through text', async ({ page }, info) => {
  await editor(page, 'Name').fill('Long Resume')
  await expect(page.getByText('Saved in this browser')).toBeVisible()
  const doc = JSON.parse((await page.evaluate(() => localStorage.getItem('resume-creator:document')))!)
  const work = doc.sections.find((s: { id: string }) => s.id === 'work')
  work.items = Array.from({ length: 22 }, (_, i) => ({
    ...work.items[0], id: `job${i}`, title: `<p><strong>Job number ${i + 1}</strong></p>`,
    html: `<p>${`Did useful things in job ${i + 1}. `.repeat(3 + (i % 5) * 3)}</p>`,
  }))
  await page.getByTestId('import-input').setInputFiles({ name: 'long.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(doc)) })
  await expect(page.locator('.page-edge').first()).toBeAttached()
  const onScreen = Number(await page.locator('.sheet').getAttribute('data-pages'))
  // Which page each job is on, according to the editor.
  const expected = await page.evaluate(() => {
    const sheet = document.querySelector('.sheet')!.getBoundingClientRect()
    return [...document.querySelectorAll('.block-entries .entry-title')]
      .filter((el) => el.textContent!.startsWith('Job number'))
      .map((el) => Math.floor((el.getBoundingClientRect().top - sheet.top) / ((297 * 96) / 25.4)))
  })
  const { data, pages } = await readPdf(page)
  await writeFile(info.outputPath('long.pdf'), data)
  expect(onScreen).toBeGreaterThan(2)
  expect(pages).toHaveLength(onScreen)
  expected.forEach((p, i) => expect(pages[p].text).toMatch(new RegExp(`Job number ${i + 1}\\b`)))
  for (const { ys, height } of pages) {
    expect(Math.min(...ys)).toBeGreaterThan(30)
    expect(Math.max(...ys)).toBeLessThan(height - 28)
  }
})

test('the button opens the print dialog with a sensible file name', async ({ page }) => {
  await page.evaluate(() => {
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'))
      ;(window as any).printedAs = document.title
      window.dispatchEvent(new Event('afterprint'))
    }
  })
  await page.getByRole('button', { name: 'Save as PDF' }).click()
  await expect.poll(() => page.evaluate(() => (window as any).printedAs)).toBe('Resume-Alex-Voorbeeld')
  await expect(page).toHaveTitle('Resume Creator')
})
