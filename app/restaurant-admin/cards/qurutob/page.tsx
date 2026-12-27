import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { displayFont, textFont } from '@/components/restaurant/qurutob/fonts'
import { PrintButton } from '@/components/restaurant/qurutob/print-button'
import { TableCard } from '@/components/restaurant/qurutob/table-card'
import { isTemporaryAddress, readTables } from '@/lib/restaurant/table-cards'
import { linkOrigin } from '@/lib/site-url'
import '@/components/restaurant/qurutob/table-card.css'

export const metadata: Metadata = { title: 'Карточки на столы · Qurutob.uz', robots: { index: false } }

type Props = { searchParams: Promise<{ tables?: string | string[]; site?: string | string[] }> }

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim()

export default async function QurutobCardsPage({ searchParams }: Props) {
  const query = await searchParams
  const host = (await headers()).get('host') ?? 'localhost'
  const site = single(query.site) || linkOrigin((/^(localhost|[\d.]+)(:|$)/.test(host) ? 'http://' : 'https://') + host)
  const wanted = single(query.tables) || '1-12'
  const tables = readTables(wanted)

  return (
    <main className={`qc ${displayFont.variable} ${textFont.variable}`}>
      <header className="qc-setup">
        <h1>Карточки на столы</h1>
        <p>
          Формат А6 (105 × 148 мм), в файле уже есть по 3 мм на обрез. NFC-метку клейте сзади, по центру тарелки,
          и запишите в неё ту же ссылку, что в QR-коде этого стола.
        </p>
        {isTemporaryAddress(site) && (
          <p className="qc-warning" role="status">
            Адрес сайта временный. Для пробы можно напечатать одну карточку, весь тираж — только когда будет свой домен,
            иначе коды перестанут открываться.
          </p>
        )}
        <form>
          <label>
            Столы
            <input name="tables" defaultValue={wanted} placeholder="1-12, 15, VIP 1" />
          </label>
          <label>
            Адрес сайта
            <input name="site" defaultValue={site} placeholder="https://qurutob.uz" inputMode="url" />
          </label>
          <button>Показать</button>
          <PrintButton />
        </form>
      </header>
      {tables.length === 0 && <p>Укажите столы, например: 1-12, 15, VIP 1. В номере не больше 12 знаков.</p>}
      <ul className="qc-cards">
        {tables.map((table) => <li className="qc-card" key={table}><TableCard table={table} site={site} /></li>)}
      </ul>
    </main>
  )
}
