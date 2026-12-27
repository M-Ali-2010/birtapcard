import QRCode from 'qrcode'
import { describe, expect, it } from 'vitest'
import { cardAddress, isTemporaryAddress, qrPath, readTables } from '../../lib/restaurant/table-cards'

describe('table cards', () => {
  it('reads tables the way people write them', () => {
    expect(readTables('1-4, 7, VIP 1')).toEqual(['1', '2', '3', '4', '7', 'VIP 1'])
    expect(readTables(' 3 – 5 ,5, 5 ')).toEqual(['3', '4', '5'])
    expect(readTables('5-3')).toEqual(['3', '4', '5'])
    expect(readTables('')).toEqual([])
  })

  it('does not print a thousand cards by a slip of the finger, nor a number the database would refuse', () => {
    expect(readTables('1-5000')).toHaveLength(200)
    expect(readTables('a table with a very long name')).toEqual([])
  })

  it('leads to that venue and that table whatever the address looks like', () => {
    expect(cardAddress('https://birtapcard.uz', 'qurutob', '5')).toBe('https://birtapcard.uz/restaurant/qurutob/table/5')
    expect(cardAddress('birtapcard.uz/', 'qurutob', 'VIP 1')).toBe('https://birtapcard.uz/restaurant/qurutob/table/VIP%201')
    expect(cardAddress('http://localhost:3000', 'qurutob', '5')).toBe('http://localhost:3000/restaurant/qurutob/table/5')
  })

  it('knows an address that must not go to the printer', () => {
    expect(['http://localhost:3311', 'https://birtapcard.vercel.app', 'http://192.168.1.4:3000', 'abc'].map(isTemporaryAddress)).toEqual([true, true, true, true])
    expect(['https://birtapcard.uz', 'menu.qurutob.uz'].map(isTemporaryAddress)).toEqual([false, false])
  })

  it('draws every dark square of the code and nothing else', () => {
    const { size, path } = qrPath('https://birtapcard.uz/restaurant/qurutob/table/5')
    const { modules } = QRCode.create('https://birtapcard.uz/restaurant/qurutob/table/5', { errorCorrectionLevel: 'M' })
    const drawn = new Set<number>()
    for (const [, x, y, width] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < Number(width); i++) drawn.add(Number(y) * size + Number(x) + i)
    const dark = [...modules.data].flatMap((on, index) => (on ? [index] : []))
    expect(size).toBe(modules.size)
    expect([...drawn].sort((a, b) => a - b)).toEqual(dark)
  })
})
