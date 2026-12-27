import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const files = ['app', 'components', 'lib'].flatMap((top) =>
  readdirSync(join(ROOT, top), { recursive: true, encoding: 'utf8' }).map((name) => join(top, name)))
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
const code = files.filter((path) => /\.tsx?$/.test(path))

/** Files that import the given one, at any distance. */
function usersOf(path: string): Set<string> {
  const found = new Set<string>()
  const queue = [path]
  while (queue.length) {
    const target = queue.pop()!
    const bare = target.replace(/\.tsx?$/, '')
    for (const user of code) {
      if (found.has(user)) continue
      const imports = [...read(user).matchAll(/from '([^']+)'|import '([^']+)'|import\('([^']+)'\)/g)].map((match) => match[1] ?? match[2] ?? match[3])
      const hit = imports.some((name) => (name.startsWith('@/') ? name.slice(2) : name.startsWith('.') ? relative(ROOT, join(ROOT, dirname(user), name)) : name) === bare)
      if (hit) {
        found.add(user)
        queue.push(user)
      }
    }
  }
  return found
}

/** The page sits in a folder whose layout, or a layout above it, brings the venue typefaces. */
function hasMenuFonts(page: string): boolean {
  for (let folder = dirname(page); folder !== '.' && folder !== 'app'; folder = dirname(folder)) {
    if (files.includes(join(folder, 'layout.tsx')) && read(join(folder, 'layout.tsx')).includes('MenuFonts')) return true
  }
  return false
}

describe('typefaces of the venue themes', () => {
  // A missing variable falls back to another typeface without any error, so only a check like this notices.
  it('are loaded by every page whose styles ask for them', () => {
    const styles = files.filter((path) => path.endsWith('.module.css') && /--font-(menu|mant)-/.test(read(path)))
    const pages = styles.flatMap((path) => [...usersOf(path)]).filter((path) => path.startsWith('app/') && path.endsWith('page.tsx'))
    expect(styles.length).toBeGreaterThanOrEqual(2)
    expect(pages.length).toBeGreaterThanOrEqual(2)
    expect(pages.filter((page) => !hasMenuFonts(page))).toEqual([])
  })

  it('are loaded where the shared stylesheet uses them: guest menus and order pages', () => {
    for (const page of ['app/restaurant/[slug]/table/[number]/page.tsx', 'app/restaurant/order/[token]/page.tsx']) expect(hasMenuFonts(page), page).toBe(true)
  })
})
