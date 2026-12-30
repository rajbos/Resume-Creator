import type { ResumeDocument } from './model'

export function fileBaseName(doc: ResumeDocument, prefix: string): string {
  const slug = doc.header.name.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')
  return slug ? `${prefix}-${slug}` : prefix
}

export function downloadJson(doc: ResumeDocument, name: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Crops to a square and shrinks, so a phone photo fits in local storage. */
export async function readPhoto(file: File): Promise<string> {
  const size = 480
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff'
  context.fillRect(0, 0, size, size)
  const edge = Math.min(image.width, image.height)
  // Portraits: keep the upper part, where the face is.
  const y = (image.height - edge) * (image.height > image.width ? 0.2 : 0.5)
  context.drawImage(image, (image.width - edge) / 2, y, edge, edge, 0, 0, size, size)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.88)
}
