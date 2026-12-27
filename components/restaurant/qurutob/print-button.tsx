'use client'

export function PrintButton() {
  return <button type="button" className="is-main" onClick={() => window.print()}>Печать или PDF</button>
}
