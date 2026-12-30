import { readFile } from 'node:fs/promises'
import { block, editor, expect, readPdf, saved, test } from './helpers'

test('starts with fake data and survives a reload after editing', async ({ page }) => {
  await expect(editor(page, 'Name')).toHaveText('Alex Voorbeeld')
  await expect(page.getByText('Example data', { exact: true })).toBeVisible()
  await editor(page, 'Name').fill('Robin Test')
  await saved(page)
  await page.reload()
  await expect(editor(page, 'Name')).toHaveText('Robin Test')
})

test('credits the maker and links to the source', async ({ page }) => {
  const footer = page.getByRole('contentinfo').filter({ hasText: 'Made with' })
  await expect(footer.getByRole('link', { name: 'Rob Bos' })).toHaveAttribute('href', 'https://github.com/rajbos')
  await expect(footer.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', 'https://github.com/rajbos/Resume-Creator')
})

test('formats text in place, keeps the caret, and undoes', async ({ page }) => {
  const text = editor(page, 'Profile text')
  await text.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Plain ')
  await page.getByRole('button', { name: 'Bold', exact: true }).click()
  await page.keyboard.type('strong')
  await page.getByRole('button', { name: 'Bold', exact: true }).click()
  await page.keyboard.type(' end')
  await expect(text.locator('strong')).toHaveText('strong')
  await expect(text).toHaveText('Plain strong end')
  await page.getByRole('button', { name: 'Bullet list' }).click()
  await expect(text.locator('ul li')).toHaveText('Plain strong end')
  await saved(page)
  await page.reload()
  await expect(text.locator('ul strong')).toHaveText('strong')

  await editor(page, 'Name').click()
  await page.keyboard.press('End')
  await page.keyboard.type(' Jr')
  await expect(editor(page, 'Name')).toHaveText('Alex Voorbeeld Jr')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(editor(page, 'Name')).toHaveText('Alex Voorbeeld')
  await page.keyboard.press('ControlOrMeta+y')
  await expect(editor(page, 'Name')).toHaveText('Alex Voorbeeld Jr')
})

test('adds links and refuses unsafe ones', async ({ page }) => {
  const text = editor(page, 'Profile text')
  await text.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.getByRole('button', { name: 'Link', exact: true }).click()
  await page.getByLabel('Link address').fill('javascript:alert(1)')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByLabel('Link address')).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel('Link address').fill('example.com/work')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(text.locator('a').first()).toHaveAttribute('href', 'https://example.com/work')
})

test('adds, moves and deletes blocks and items', async ({ page }) => {
  const main = page.locator('[data-column=main]')
  const titles = main.getByRole('textbox', { name: 'Block title' })
  await main.getByRole('button', { name: 'Add block' }).click()
  await main.getByRole('button', { name: 'Bullet list' }).click()
  await titles.last().fill('Awards')
  const awards = block(page, 'Awards')
  await awards.getByRole('textbox', { name: 'List item' }).click()
  await page.keyboard.type('First')
  await page.keyboard.press('Enter')
  await expect(awards.getByRole('textbox', { name: 'List item' }).nth(1)).toBeFocused()
  await page.keyboard.type('Second')
  await expect(awards.getByRole('textbox', { name: 'List item' })).toHaveText(['First', 'Second'])

  await awards.getByRole('button', { name: 'Move Awards up' }).click()
  await expect(titles).toHaveText(['Profile', 'Education', 'Work experience', 'Awards', 'Memberships'])
  await awards.hover()
  await awards.getByRole('button', { name: 'Move Awards to the other column' }).click()
  await expect(page.locator('[data-column=side]').getByRole('textbox', { name: 'Block title' }).last()).toHaveText('Awards')
  await awards.hover()
  await awards.getByRole('button', { name: 'Delete Awards' }).click()
  await expect(awards).toHaveCount(0)
})

test('drags blocks and items with the mouse', async ({ page }) => {
  const drag = async (handle: import('@playwright/test').Locator, target: import('@playwright/test').Locator) => {
    const from = (await handle.boundingBox())!
    const to = (await target.boundingBox())!
    await page.mouse.move(from.x + 8, from.y + 8)
    await page.mouse.down()
    await page.mouse.move(from.x + 8, from.y - 10, { steps: 3 })
    await page.mouse.move(from.x + 8, to.y + 4, { steps: 12 })
    await page.mouse.up()
  }
  const hobbies = block(page, 'Hobbies and interests')
  const items = hobbies.getByRole('textbox', { name: 'List item' })
  await items.nth(2).hover()
  await drag(hobbies.getByRole('button', { name: 'Move item' }), items.nth(0))
  await expect(items).toHaveText(['Board games', 'Football', 'Running'])

  const education = block(page, 'Education')
  await education.hover()
  await drag(education.getByRole('button', { name: 'Drag Education' }), block(page, 'Profile'))
  await expect(page.locator('[data-column=main]').getByRole('textbox', { name: 'Block title' }).first()).toHaveText('Education')
})

test('adds a description to an entry on request', async ({ page }) => {
  const education = block(page, 'Education')
  const descriptions = education.getByRole('textbox', { name: 'Description' })
  await expect(descriptions).toHaveCount(1)
  await education.getByRole('textbox', { name: 'Title', exact: true }).nth(1).click()
  await education.getByRole('button', { name: 'Add description' }).click()
  await expect(descriptions.nth(1)).toBeFocused()
  await page.keyboard.type('Economics and history')
  await expect(descriptions.nth(1)).toHaveText('Economics and history')
})

test('exports JSON and imports it again', async ({ page }) => {
  await editor(page, 'Name').fill('Robin Test')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Resume-Robin-Test.json')
  const json = await readFile(await file.path(), 'utf8')

  await page.getByRole('button', { name: 'Load example' }).click()
  await expect(editor(page, 'Name')).toHaveText('Alex Voorbeeld')
  await page.getByTestId('import-input').setInputFiles({ name: 'cv.json', mimeType: 'application/json', buffer: Buffer.from(json) })
  await expect(editor(page, 'Name')).toHaveText('Robin Test')

  await page.getByTestId('import-input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('not a Resume Creator file')
  await expect(editor(page, 'Name')).toHaveText('Robin Test')
})

test('neutralizes markup in an imported file', async ({ page }) => {
  await editor(page, 'Name').fill('X')
  await saved(page)
  const doc = JSON.parse((await page.evaluate(() => localStorage.getItem('resume-creator:document')))!)
  doc.sections.find((s: { id: string }) => s.id === 'profile').html =
    '<p>Safe<img src=x onerror="window.pwned=1"><script>window.pwned=1</script><a href="javascript:window.pwned=1">link</a></p>'
  await page.getByTestId('import-input').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(doc)) })
  const text = editor(page, 'Profile text')
  await expect(text).toContainText('Safe')
  await expect(text.locator('img:not(.ProseMirror-separator), script, a[href^="javascript"]')).toHaveCount(0)
  expect(await page.evaluate(() => 'pwned' in window)).toBe(false)
})

test('stores a resized photo and prints it', async ({ page }) => {
  const png = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 1200
    c.height = 1800
    c.getContext('2d')!.fillRect(0, 0, 1200, 1800)
    return c.toDataURL('image/png').split(',')[1]
  }), 'base64')
  await page.getByTestId('photo-input').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })
  const photo = page.locator('.photo img')
  await expect(photo).toHaveJSProperty('naturalWidth', 480)
  await saved(page)
  await page.reload()
  await expect(photo).toBeVisible()
  await page.getByTestId('photo-input').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nope') })
  await expect(page.getByRole('alert')).toContainText('could not be read')
})

test('fits a phone screen without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await expect.poll(async () => (await page.locator('.sheet').boundingBox())!.width).toBeLessThan(390)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  // The scaled-down sheet must still produce a full-size PDF.
  const { pages } = await readPdf(page)
  expect(pages).toHaveLength(1)
})
