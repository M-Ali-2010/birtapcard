import QRCode from 'qrcode'

/** The longest table number the database accepts. */
const MAX_NAME = 12
const MAX_CARDS = 200

/** "1-12, 15, VIP 1" → every table on its own, without repeats. */
export function readTables(text: string): string[] {
  const tables = text.split(',').flatMap((part) => {
    const range = /^\s*(\d+)\s*[-–—]\s*(\d+)\s*$/.exec(part)
    if (!range) return part.trim()
    const [first, last] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b)
    return Array.from({ length: Math.min(last - first + 1, MAX_CARDS) }, (_, index) => String(first + index))
  })
  return [...new Set(tables)].filter((table) => table && table.length <= MAX_NAME).slice(0, MAX_CARDS)
}

function siteOf(address: string): URL | null {
  try {
    return new URL(/^https?:\/\//i.test(address.trim()) ? address.trim() : `https://${address.trim()}`)
  } catch {
    return null
  }
}

export function cardAddress(site: string, slug: string, table: string): string {
  return `${siteOf(site)?.origin ?? ''}/restaurant/${slug}/table/${encodeURIComponent(table)}`
}

/** A card outlives a deploy: a local, numeric or *.vercel.app address must not be printed on it. */
export function isTemporaryAddress(site: string): boolean {
  const host = siteOf(site)?.hostname ?? ''
  return !host.includes('.') || /^[\d.]+$/.test(host) || host.endsWith('.vercel.app') || host.endsWith('.local')
}

/** The code as one vector path, a row of squares at a time: sharp at any size a printer asks for. */
export function qrPath(text: string): { size: number; path: string } {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const { size, data } = modules
  let path = ''
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!data[y * size + x]) continue
      let width = 1
      while (x + width < size && data[y * size + x + width]) width++
      path += `M${x} ${y}h${width}v1h-${width}z`
      x += width
    }
  }
  return { size, path }
}
