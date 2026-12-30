import { expect, it } from 'vitest'
import { pageCount, paginate, type Unit } from '../src/paginate'

const page = { height: 1000, marginTop: 50, marginBottom: 50 }
const unit = (top: number, height: number, keepWithNext = false): Unit => ({ top, height, keepWithNext })

it('leaves a single page alone', () => {
  const result = paginate([unit(50, 400), unit(450, 500)], page)
  expect(result.pushes).toEqual([0, 0])
  expect(pageCount(result.bottom, page)).toBe(1)
})
it('moves a unit that would be cut to the top margin of the next page, and the rest along', () => {
  const { pushes, bottom } = paginate([unit(50, 800), unit(850, 200), unit(1050, 100)], page)
  expect(pushes).toEqual([0, 200, 0])
  expect(bottom).toBe(1350)
  expect(pageCount(bottom, page)).toBe(2)
})
it('keeps a heading with the item below it', () => {
  expect(paginate([unit(50, 800), unit(850, 40, true), unit(890, 200)], page).pushes).toEqual([0, 200, 0])
})
it('lets a unit taller than a page flow', () => {
  expect(paginate([unit(50, 100), unit(150, 1500)], page).pushes).toEqual([0, 0])
})
it('handles more than two pages', () => {
  const units = Array.from({ length: 9 }, (_, i) => unit(50 + i * 400, 400))
  const { pushes, bottom } = paginate(units, page)
  let shift = 0
  units.forEach((u, i) => {
    shift += pushes[i]
    const top = (u.top + shift) % 1000
    expect(top).toBeGreaterThanOrEqual(50)
    expect(top + u.height).toBeLessThanOrEqual(950)
  })
  expect(pageCount(bottom, page)).toBe(5)
})
