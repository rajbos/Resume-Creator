import { expect, test as base, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

/** Every test also fails on console errors and on any request to another origin. */
export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const problems: string[] = []
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
    page.on('pageerror', (e) => problems.push(String(e)))
    page.on('request', (r) => {
      if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(baseURL!)) problems.push(`Request outside the site: ${r.url()}`)
    })
    page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`))
    await page.goto('./')
    await page.evaluate(() => document.fonts.ready)
    await use(page)
    expect(problems).toEqual([])
  },
})
export { expect }

export const editor = (page: Page, label: string) => page.getByRole('textbox', { name: label, exact: true })
export const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
export const saved = (page: Page) => expect(page.getByText('Saved in this browser')).toBeVisible()

export async function readPdf(page: Page) {
  const data = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  const pdf = await getDocument({ data: new Uint8Array(data), verbosity: 0 }).promise
  const pages = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const p = await pdf.getPage(n)
    const { items } = await p.getTextContent()
    const [, , width, height] = p.view
    const text = items.flatMap((i) => ('str' in i && i.str.trim() ? [{ str: i.str, y: height - i.transform[5] }] : []))
    const links = (await p.getAnnotations()).map((a) => a.url).filter(Boolean) as string[]
    pages.push({ width, height, text: text.map((t) => t.str).join(' ').replace(/\s+/g, ' '), ys: text.map((t) => t.y), links })
  }
  return { data, pages }
}
