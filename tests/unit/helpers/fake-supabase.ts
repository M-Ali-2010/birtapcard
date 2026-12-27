/**
 * An in-memory stand-in for the Supabase client: just enough of the query builder to run the real
 * bot and API code against plain rows. Filters, updates and "returning" behave like PostgREST.
 */
export type Row = Record<string, unknown>
type Result = { data: unknown; error: { message: string; code?: string } | null; count: number | null }

const NO_ROWS = { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' }

export class FakeSupabase {
  constructor(public tables: Record<string, Row[]>) {}

  /** Tables whose writes must fail, to check error handling. */
  failWrites = new Set<string>()

  /** Tables this database does not have yet, because their migration was not run. */
  missing = new Set<string>()

  from(table: string) {
    this.tables[table] ??= []
    return new FakeQuery(this, table)
  }
}

class FakeQuery implements PromiseLike<Result> {
  private filters: ((row: Row) => boolean)[] = []
  private action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'
  private values: Row[] = []
  private conflict: string[] = []
  private returning = true
  private headOnly = false
  private mode: 'many' | 'single' | 'maybe' = 'many'
  private sort: { column: string; ascending: boolean }[] = []
  private max = Infinity

  constructor(private db: FakeSupabase, private table: string) {}

  select(_columns = '*', options: { count?: string; head?: boolean } = {}) {
    this.returning = true
    this.headOnly = options.head ?? false
    return this
  }
  insert(values: Row | Row[]) { return this.write('insert', values) }
  update(values: Row) { return this.write('update', values) }
  upsert(values: Row | Row[], options: { onConflict?: string } = {}) {
    this.conflict = (options.onConflict ?? 'id').split(',')
    return this.write('upsert', values)
  }
  delete() { return this.write('delete', []) }

  eq(column: string, value: unknown) { return this.where((row) => row[column] === value) }
  is(column: string, value: unknown) { return this.where((row) => (row[column] ?? null) === value) }
  in(column: string, values: unknown[]) { return this.where((row) => values.includes(row[column])) }
  gte(column: string, value: string | number) { return this.where((row) => (row[column] as string) >= value) }
  lte(column: string, value: string | number) { return this.where((row) => (row[column] as string) <= value) }
  not(column: string, operator: string, value: unknown) {
    if (operator !== 'is') throw new Error(`FakeSupabase: not(${operator}) is not supported`)
    return this.where((row) => (row[column] ?? null) !== value)
  }
  order(column: string, options: { ascending?: boolean } = {}) {
    this.sort.push({ column, ascending: options.ascending ?? true })
    return this
  }
  limit(count: number) { this.max = count; return this }
  single() { this.mode = 'single'; return this }
  maybeSingle() { this.mode = 'maybe'; return this }

  then<A = Result, B = never>(
    resolve?: ((value: Result) => A | PromiseLike<A>) | null,
    reject?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve().then(() => this.run()).then(resolve, reject)
  }

  private where(filter: (row: Row) => boolean) { this.filters.push(filter); return this }
  private write(action: FakeQuery['action'], values: Row | Row[]) {
    this.action = action
    this.values = Array.isArray(values) ? values : [values]
    this.returning = false
    return this
  }

  private run(): Result {
    if (this.db.missing.has(this.table)) {
      return { data: null, error: { message: `Could not find the table 'public.${this.table}' in the schema cache`, code: 'PGRST205' }, count: null }
    }
    const rows = this.db.tables[this.table]
    if (this.action !== 'select' && this.db.failWrites.has(this.table)) {
      return { data: null, error: { message: `write to ${this.table} failed` }, count: null }
    }
    let touched = rows.filter((row) => this.filters.every((filter) => filter(row)))

    if (this.action === 'insert') {
      touched = this.values.map((value) => ({ id: `${this.table}-${rows.length + 1}`, ...value }))
      rows.push(...touched)
    }
    if (this.action === 'upsert') {
      touched = this.values.map((value) => {
        const existing = rows.find((row) => this.conflict.every((column) => row[column] === value[column]))
        if (existing) return Object.assign(existing, value)
        const created = { id: `${this.table}-${rows.length + 1}`, ...value }
        rows.push(created)
        return created
      })
    }
    if (this.action === 'update') touched.forEach((row) => Object.assign(row, this.values[0]))
    if (this.action === 'delete') this.db.tables[this.table] = rows.filter((row) => !touched.includes(row))

    for (const { column, ascending } of [...this.sort].reverse()) {
      touched = [...touched].sort((a, b) => {
        const order = String(a[column] ?? '').localeCompare(String(b[column] ?? ''))
        return ascending ? order : -order
      })
    }
    const count = touched.length
    const data = touched.slice(0, this.max).map((row) => ({ ...row }))
    if (!this.returning || this.headOnly) return { data: null, error: null, count }
    if (this.mode === 'many') return { data, error: null, count }
    if (data.length === 1) return { data: data[0], error: null, count }
    if (data.length === 0 && this.mode === 'maybe') return { data: null, error: null, count }
    return { data: null, error: NO_ROWS, count }
  }
}
