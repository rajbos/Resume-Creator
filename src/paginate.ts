export interface Unit {
  /** Position and height without any pushes, in CSS px from the top of the sheet. */
  top: number
  height: number
  /** Headings must not be left alone at the bottom of a page. */
  keepWithNext: boolean
}

export interface PageMetrics {
  height: number
  marginTop: number
  marginBottom: number
}

/**
 * Decides how far to push each unit down so none is cut by a page edge.
 * Screen and print use the same result, which is what makes the preview exact.
 * A unit taller than a page can't be kept whole and is left to flow.
 */
export function paginate(units: Unit[], page: PageMetrics): { pushes: number[]; bottom: number } {
  const usable = page.height - page.marginTop - page.marginBottom
  let shift = 0
  let bottom = 0
  const pushes = units.map((unit, i) => {
    const top = unit.top + shift
    let height = unit.height
    const next = units[i + 1]
    if (unit.keepWithNext && next) {
      const together = next.top + next.height - unit.top
      if (together <= usable) height = together
    }
    const index = Math.floor(top / page.height)
    const start = index * page.height
    let push = 0
    if (index > 0 && top < start + page.marginTop) push = start + page.marginTop - top
    else if (top + height > start + page.height - page.marginBottom && height <= usable)
      push = start + page.height + page.marginTop - top
    // Ignore sub-pixel noise so repeated measuring settles.
    if (push < 0.5) push = 0
    shift += push
    bottom = Math.max(bottom, top + push + unit.height)
    return push
  })
  return { pushes, bottom }
}

export const pageCount = (bottom: number, page: PageMetrics) =>
  Math.max(1, Math.ceil((bottom - 0.5) / page.height))
