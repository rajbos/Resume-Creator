import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from 'react'
import type { ResumeDocument } from './model'
import { pageCount, paginate, type PageMetrics, type Unit } from './paginate'

const MM = 96 / 25.4
const SHEET_WIDTH = 210 * MM
export const page: PageMetrics = { height: 297 * MM, marginTop: 13 * MM, marginBottom: 11 * MM }

/** Measures the sheet, sets each unit's push and returns the number of pages. */
function layout(sheet: HTMLElement): number {
  const box = sheet.getBoundingClientRect()
  const scale = box.width / SHEET_WIDTH
  let pages = 1
  for (const column of sheet.querySelectorAll('[data-column]')) {
    const elements = [...column.querySelectorAll<HTMLElement>('[data-unit]')].filter((el) => el.offsetParent)
    const old = elements.map((el) => Number(el.dataset.push ?? 0))
    let applied = 0
    const units = elements.map((el, i): Unit => {
      const rect = el.getBoundingClientRect()
      const top = (rect.top - box.top) / scale - applied
      applied += old[i]
      return { top, height: rect.height / scale - old[i], keepWithNext: 'keep' in el.dataset }
    })
    const { pushes, bottom } = paginate(units, page)
    elements.forEach((el, i) => {
      if (Math.abs(pushes[i] - old[i]) < 0.5) return
      if (pushes[i]) el.dataset.push = String(pushes[i])
      else delete el.dataset.push
      el.style.setProperty('--push', `${pushes[i]}px`)
    })
    pages = Math.max(pages, pageCount(bottom, page))
  }
  return pages
}

export function usePagination(ref: RefObject<HTMLElement | null>, doc: ResumeDocument): number {
  const [pages, setPages] = useState(1)
  const run = useCallback(() => {
    // A dragged block is moved by a transform, which would distort the measurement.
    if (ref.current && !ref.current.querySelector('.dragging')) setPages(layout(ref.current))
  }, [ref])

  useLayoutEffect(run, [run, doc])

  useEffect(() => {
    const observer = new ResizeObserver(run)
    ref.current?.querySelectorAll('[data-column]').forEach((el) => observer.observe(el))
    document.fonts?.addEventListener('loadingdone', run)

    // Printing hides placeholders, so lay out once more for paper. This also covers Ctrl+P.
    const before = () => {
      const sheet = ref.current
      if (!sheet) return
      document.documentElement.classList.add('printing')
      sheet.style.setProperty('--pages', String(layout(sheet)))
    }
    const after = () => {
      document.documentElement.classList.remove('printing')
      const sheet = ref.current
      if (!sheet) return
      const count = layout(sheet)
      sheet.style.setProperty('--pages', String(count))
      setPages(count)
    }
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      observer.disconnect()
      document.fonts?.removeEventListener('loadingdone', run)
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [ref, run])

  return pages
}
