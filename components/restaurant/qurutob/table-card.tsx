import { cardAddress, qrPath } from '@/lib/restaurant/table-cards'
import { LETTERS } from './wordmark'

/** The artwork is A6 (105 × 148 mm) with 3 mm on every side to trim; one unit here is one millimetre. */
const WIDTH = 111
const HEIGHT = 154
const PLATE = { x: 55.5, y: 51.5, r: 41 }
const SLAB = 109
const RIM = 3.4
const CODE = { x: 9.6, y: 116.8, size: 30 }
const WORDS = 47.4

/** Uzbek first: it is the menu's own first language. The code needs no words, the tag behind the plate does. */
const HOW_TO = ['Telefonni likopchaga tegizing', 'Поднесите телефон к тарелке', 'Tap the plate with your phone']

const rim = Array.from({ length: 30 }, (_, index) => `M${index * 4 - 3} ${SLAB + RIM}h1.75l1 ${-RIM}h-1.75z`).join('')

/** Drawn along the way from the plate to the upper right corner: a phone held to the plate. */
const waves = [44.4, 46.8, 49.2].map((radius) => {
  const [x, y] = [radius * Math.sin(0.15), radius * Math.cos(0.15)]
  return `M${-x.toFixed(2)} ${-y.toFixed(2)}A${radius} ${radius} 0 0 1 ${x.toFixed(2)} ${-y.toFixed(2)}`
})
const PHONE = 'M-1.7 -61.4h3.4a1.2 1.2 0 0 1 1.2 1.2v7.6a1.2 1.2 0 0 1-1.2 1.2h-3.4a1.2 1.2 0 0 1-1.2-1.2v-7.6a1.2 1.2 0 0 1 1.2-1.2zM-1.9 -59.6v6.3h3.8v-6.3z'

/**
 * The card on the table. Its plate, with the table's number in the middle, is the first picture on the
 * guest's phone: the plate they have just touched comes alive. The NFC tag goes behind the plate.
 */
export function TableCard({ table, site }: { table: string; site: string }) {
  const code = qrPath(cardAddress(site, 'qurutob', table))
  const digits = PLATE.r * 2 * Math.min(0.24, 0.37 / table.length)
  return (
    <svg className="qc-art" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Стол ${table}`}>
      <image href="/venues/qurutob/card/art.webp" width={WIDTH} height={HEIGHT} preserveAspectRatio="none" />
      <text className="qc-number" x={PLATE.x} y={PLATE.y + digits * 0.335} fontSize={digits} textAnchor="middle">{table}</text>
      <g transform={`translate(${PLATE.x} ${PLATE.y}) rotate(45)`}>
        {waves.map((path) => <path key={path} d={path} fill="none" stroke="#fff" strokeWidth="1.15" strokeLinecap="round" />)}
        <path d={PHONE} fill="#fff" fillRule="evenodd" />
      </g>
      <svg x={PLATE.x - 24} y="96.7" width="48" height="7.91" viewBox="9 7 686 113" fill="#fff"><path d={LETTERS} /></svg>

      <rect x="0" y={SLAB} width={WIDTH} height={HEIGHT - SLAB} fill="#f4f6fc" />
      <path d={rim} fill="#3f57c6" />
      <svg x={CODE.x} y={CODE.y} width={CODE.size} height={CODE.size} viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges">
        <path d={code.path} fill="#01310f" />
      </svg>
      <text className="qc-menu" x={WORDS - 0.8} y="129.9">MENU</text>
      {HOW_TO.map((line, index) => <text key={line} className="qc-how" x={WORDS} y={136.4 + index * 5.05}>{line}</text>)}
    </svg>
  )
}
