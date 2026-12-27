/**
 * The painted plate of the Qurutob logo, redrawn as vector rings in a box 200 units wide around 0,0.
 * Counts and radii are measured from the logo: 72 rim dashes, a 24-fold wave, 12 leaves, 8 petals.
 */
type Point = [x: number, y: number]

/** Clockwise from the top, like a clock face. */
function at(radius: number, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180
  return [radius * Math.sin(angle), -radius * Math.cos(angle)]
}

const xy = ([x, y]: Point) => `${+x.toFixed(2)} ${+y.toFixed(2)}`
const repeat = (count: number, draw: (degrees: number) => string) => Array.from({ length: count }, (_, i) => draw((i * 360) / count)).join('')

/** A closed chain of arcs between cusps, bulging outwards or inwards. */
function scallops(count: number, cusp: number, bulge: number, start: number, sweep: 0 | 1): string {
  const step = 360 / count
  return `M${xy(at(cusp, start))}${repeat(count, (a) => `A${bulge} ${bulge} 0 0 ${sweep} ${xy(at(cusp, start + a + step))}`)}Z`
}

/** A pointed petal from one radius to another. */
function petal(degrees: number, inner: number, outer: number, width: number): string {
  const middle = inner + (outer - inner) * 0.56
  const spread = (width / middle) * (180 / Math.PI)
  return `M${xy(at(inner, degrees))}Q${xy(at(middle, degrees - spread))} ${xy(at(outer, degrees))}Q${xy(at(middle, degrees + spread))} ${xy(at(inner, degrees))}Z`
}

/** A leaf drop: the tip at `from`, the round end `length` away in the direction `turn` off the radius. */
function drop(degrees: number, from: number, turn: number, length: number, width: number): string {
  const [x, y] = at(from, degrees)
  const place = (along: number, across: number): Point => {
    const [dx, dy] = at(along, degrees + turn)
    const [ex, ey] = at(across, degrees + turn + 90)
    return [x + dx + ex, y + dy + ey]
  }
  const side = (sign: 1 | -1) => [xy(place(length * 0.3, sign * width * 0.55)), xy(place(length * 1.02, sign * width * 0.72))] as const
  const [a, b] = side(1)
  const [c, d] = side(-1)
  return `M${xy([x, y])}C${a} ${b} ${xy(place(length, 0))}C${d} ${c} ${xy([x, y])}Z`
}

export const PLATE = {
  /** Slanted brush strokes of the rim; stroke them with round caps. */
  rim: repeat(72, (a) => `M${xy(at(92.3, a - 0.75))}L${xy(at(97.3, a + 0.75))}`),
  /** The ribbon of the wave: outer edge, then inner edge as a hole. */
  wave: scallops(24, 80.6, 11.6, 0, 1) + scallops(24, 74.4, 12.4, 7.5, 0),
  /** Runs along the middle of the ribbon; stroke it wide. */
  waveCentre: `M${Array.from({ length: 240 }, (_, i) => xy(at(77.8 - 2.7 * Math.cos((i * 24 * Math.PI) / 120), i * 1.5))).join('L')}Z`,
  waveDots: repeat(24, (a) => dot(at(78.5, a), 1.35) + dot(at(76.6, a + 7.5), 1.35)),
  band: repeat(48, (a) => lozenge(a + 3.75, 63.7, 2.8, 1.05)),
  leaves: repeat(12, (a) => drop(a, 50.6, 180, 10, 6.6) + drop(a, 51.4, -76, 10.6, 6.9) + drop(a, 51.4, 76, 10.6, 6.9)),
  raysCoral: repeat(12, (a) => ray(a + 15, -1) + ray(a + 15, 1)),
  raysApricot: repeat(12, (a) => ray(a + 15, -0.36) + ray(a + 15, 0.36)),
  petals: repeat(8, (a) => petal(a, 4.4, 24.6, 8.2)),
  buds: repeat(8, (a) => petal(a + 22.5, 15.6, 25, 4)),
} as const

/** One brush stroke of the fans between the leaves: thick near the centre of the plate, thin at the rim. */
function ray(degrees: number, side: number): string {
  const [thinAt, thickAt] = [degrees + side * 2.6, degrees + side * 8.2]
  return `M${xy(at(47.4, thinAt))}L${xy(at(34.6, thickAt - 1.5))}Q${xy(at(33.2, thickAt))} ${xy(at(34.6, thickAt + 1.5))}Z`
}

function dot([x, y]: Point, radius: number): string {
  return `M${xy([x - radius, y])}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`
}

/** A small lozenge lying along the ring. */
function lozenge(degrees: number, radius: number, half: number, height: number): string {
  const spread = (half / radius) * (180 / Math.PI)
  return `M${xy(at(radius, degrees - spread))}L${xy(at(radius + height, degrees))}L${xy(at(radius, degrees + spread))}L${xy(at(radius - height, degrees))}Z`
}
