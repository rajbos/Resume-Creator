import { editor, expect, readPdf, test } from './helpers'

test.describe('Dutch browser', () => {
  test.use({ locale: 'nl-NL' })

  test('starts in Dutch, with a Dutch example', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
    await expect(page.getByRole('button', { name: 'Opslaan als pdf' })).toBeVisible()
    await expect(editor(page, 'Bloktitel').first()).toHaveText('Personalia')
    const { pages } = await readPdf(page)
    expect(pages).toHaveLength(1)
    expect(pages[0].text).toContain('Werkervaring')
  })

  test('remembers a switch to English', async ({ page }) => {
    await page.getByLabel('Taal').selectOption('en')
    await expect(editor(page, 'Block title').first()).toHaveText('Personal details')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Save as PDF' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})

test('switching never changes your own text, and keeps undo', async ({ page }) => {
  await editor(page, 'Name').fill('Robin Test')
  await expect(page.getByText('Saved in this browser')).toBeVisible()
  await page.getByLabel('Language').selectOption('nl')
  await expect(page.getByText('Opgeslagen in deze browser')).toBeVisible()
  await expect(editor(page, 'Naam')).toHaveText('Robin Test')
  await expect(editor(page, 'Bloktitel').first()).toHaveText('Personal details')
  await page.getByRole('button', { name: 'Ongedaan maken' }).click()
  await expect(editor(page, 'Naam')).toHaveText('Alex Voorbeeld')
  // An open message follows the language too.
  await page.getByTestId('import-input').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('geen bestand van Resume Creator')
  await page.getByLabel('Taal').selectOption('en')
  await expect(page.getByRole('alert')).toContainText('not a Resume Creator file')
})
