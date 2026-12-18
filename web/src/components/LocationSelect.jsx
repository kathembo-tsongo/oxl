// Picks a town, port, border post or airport, optionally limited to one country
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const KIND = { town: 'town', port: 'port', border: 'border', airport: 'airport' }
// One fetch per country. A single fetch of every place stops at the server's 1,000-row limit,
// which left later countries such as Ghana with an empty list.
const cache = {}

export default function LocationSelect({ country, value, onChange, placeholder = 'Choose a town or port…' }) {
  const key = country ?? '*'
  const [locs, setLocs] = useState(cache[key] ?? [])
  useEffect(() => {
    if (cache[key]) { setLocs(cache[key]); return }
    let live = true
    ;(async () => {
      const all = []
      for (let from = 0; ; from += 1000) {
        let q = supabase.from('locations').select('*').order('country').order('name').range(from, from + 999)
        if (country) q = q.eq('country', country)
        const { data } = await q
        all.push(...(data ?? []))
        if (!data || data.length < 1000) break
      }
      cache[key] = all
      if (live) setLocs(all)
    })()
    return () => { live = false }
  }, [key]) // eslint-disable-line
  return (
    <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{placeholder}</option>
      {locs.map((l) => <option key={l.id} value={l.id}>{l.name} ({KIND[l.kind]}{country ? '' : `, ${l.country}`})</option>)}
    </select>
  )
}
