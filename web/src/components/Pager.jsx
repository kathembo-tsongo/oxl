// Short lists with Back and Next, so nobody has to scroll a long page.
// usePaged(items, size) gives the current slice; <Pager paged={...} /> draws the controls.
import { useEffect, useState } from 'react'

export function usePaged(items, size = 10) {
  const [page, setPage] = useState(0)
  const total = items.length
  const pages = Math.max(1, Math.ceil(total / size))
  // A new search or filter changes the list: go back to the first page
  useEffect(() => { setPage(0) }, [total, size])
  const p = Math.min(page, pages - 1)
  return { items: items.slice(p * size, (p + 1) * size), page: p, pages, total, size, offset: p * size, setPage }
}

export default function Pager({ paged, noun = 'items', className = '' }) {
  const { page, pages, total, size, setPage } = paged
  const one = total === 1 && noun.endsWith('s') ? noun.slice(0, -1) : noun
  if (total <= size) return total > 0 ? <p className={`px-4 py-2 text-xs text-navy/60 ${className}`}>{total} {one}</p> : null
  const from = page * size + 1
  const to = Math.min(total, (page + 1) * size)
  const btn = 'rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium hover:border-navy/40 disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <nav className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm ${className}`} aria-label="Pages">
      <span className="text-navy/70">{from}–{to} of {total.toLocaleString()} {noun}</span>
      <span className="flex items-center gap-2">
        <button type="button" className={btn} disabled={page === 0} onClick={() => setPage(page - 1)}>Back</button>
        <span className="tabular-nums text-navy/70">Page {page + 1} of {pages}</span>
        <button type="button" className={btn} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
      </span>
    </nav>
  )
}

// For places where a hook cannot go (after an early return): children(items, pager) draws the page and the controls.
export function Paged({ items, size = 10, noun, className, children }) {
  const pg = usePaged(items, size)
  return children(pg.items, <Pager paged={pg} noun={noun} className={className} />)
}
