import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, FINANCE_TYPE_LABEL, FINANCE_GROUPS, financeName } from '../supabase'
import { useAuth } from '../App'
import { PageHeader, EmptyState } from '../components/Page'
import { Paged } from '../components/Pager'

const EMPTY = {
  amount: '', purpose: '', finance_type: '', finance_type_other: '', order_confirmed: '', order_details: '',
  hs_code: '', destination_country: '', repay_days: '',
}

// Richmond (Dec 2026): the request must carry what a lender needs, such as a confirmed order from a buyer.
export default function Finance() {
  const { org } = useAuth()
  const [rows, setRows] = useState([])
  const [commodities, setCommodities] = useState([])
  const [countries, setCountries] = useState([])
  const [f, setF] = useState(EMPTY)
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = () => supabase.from('finance_requests').select('*').eq('org_id', org.id).order('created_at', { ascending: false }).then(({ data }) => setRows(data ?? []))
  useEffect(() => {
    load()
    supabase.from('commodities').select('hs_code, name').order('name').then(({ data }) => setCommodities(data ?? []))
    supabase.from('countries').select('code, name').order('name').then(({ data }) => setCountries(data ?? []))
  }, [org.id]) // eslint-disable-line
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const productName = (hs) => commodities.find((c) => c.hs_code === hs)?.name ?? hs
  const countryName = (code) => countries.find((c) => c.code === code)?.name ?? code
  // Offer the business's own products first
  const mine = commodities.filter((c) => (org.hs_codes ?? []).includes(c.hs_code))
  const others = commodities.filter((c) => !(org.hs_codes ?? []).includes(c.hs_code))
  const confirmed = f.order_confirmed === 'yes'

  async function save(e) {
    e.preventDefault(); setErr(null)
    if (!f.finance_type) { setErr('Select the financing you need.'); return }
    if (f.finance_type === 'other' && !f.finance_type_other.trim()) { setErr('Name the kind of financing you need.'); return }
    if (!f.order_confirmed) { setErr('Say whether you have a confirmed order from a buyer.'); return }
    if (confirmed && f.order_details.trim().length < 10) { setErr('Give the buyer, the goods, the quantity and the order date, so the lender can check the order.'); return }
    setBusy(true)
    const { error } = await supabase.from('finance_requests').insert({
      org_id: org.id, amount_usd: Number(f.amount), purpose: f.purpose.trim(),
      finance_type: f.finance_type, finance_type_other: f.finance_type === 'other' ? f.finance_type_other.trim() : null,
      order_confirmed: confirmed, order_details: confirmed ? f.order_details.trim() : null,
      hs_code: f.hs_code || null, destination_country: f.destination_country || null, repay_days: f.repay_days ? Number(f.repay_days) : null,
    })
    setBusy(false)
    if (error) setErr(error.message); else { setF(EMPTY); load() }
  }
  return (
    <div className="space-y-6">
    <PageHeader title="Finance" subtitle="Ask financial institutions on OXL for support. They see your request, trust level and country; your full risk report only if you share it." />
    <div className="grid gap-6 lg:grid-cols-[24rem_1fr]">
      <form onSubmit={save} className="card h-fit space-y-3">
        <h2 className="text-xl font-semibold">Request trade finance</h2>
        <p className="text-xs text-navy/60">Lenders pick requests that fit what they finance, so the more you say, the better the match. To let them see your full risk report, <Link className="text-terra" to={`/report/${org.id}`}>choose who can see it</Link>.</p>
        <div><label className="label">Select the financing you need</label>
          <select className="input" required value={f.finance_type} onChange={set('finance_type')}>
            <option value="">Choose…</option>
            {FINANCE_GROUPS.map((g) => (
              <optgroup key={g.name} label={g.name}>{g.keys.map((k) => <option key={k} value={k}>{FINANCE_TYPE_LABEL[k].name}</option>)}</optgroup>
            ))}
          </select>
          {f.finance_type && <p className="mt-1 text-xs text-navy/60">{FINANCE_TYPE_LABEL[f.finance_type].hint}</p>}</div>
        {f.finance_type === 'other' && (
          <div><label className="label">Name the financing</label>
            <input className="input" required value={f.finance_type_other} onChange={set('finance_type_other')} placeholder="e.g. Aval or avalised bill" /></div>
        )}
        <div><label className="label">Amount (USD)</label><input className="input" type="number" min="1" required value={f.amount} onChange={set('amount')} /></div>
        <div><label className="label">Do you have a confirmed order from a buyer?</label>
          <div className="grid grid-cols-2 gap-2">
            {[['yes', 'Yes, I have an order'], ['no', 'Not yet']].map(([v, t]) => (
              <button type="button" key={v} aria-pressed={f.order_confirmed === v} onClick={() => setF({ ...f, order_confirmed: v })}
                className={`rounded-lg border px-3 py-2 text-sm ${f.order_confirmed === v ? 'border-navy bg-navy text-white' : 'border-line bg-white hover:border-navy/40'}`}>{t}</button>))}
          </div></div>
        {confirmed && (
          <div><label className="label">Order details</label>
            <textarea className="input" rows={3} required value={f.order_details} onChange={set('order_details')}
              placeholder="Buyer's name and country, goods, quantity, price, order date and delivery date" />
            <p className="mt-1 text-xs text-navy/60">You can upload the purchase order itself under <Link className="text-terra" to="/documents">Documents</Link>.</p></div>
        )}
        <div><label className="label">Product</label>
          <select className="input" value={f.hs_code} onChange={set('hs_code')}>
            <option value="">Not product-specific</option>
            {mine.length > 0 && <optgroup label="Your products">{mine.map((c) => <option key={c.hs_code} value={c.hs_code}>{c.name}</option>)}</optgroup>}
            <optgroup label={mine.length ? 'All products' : 'Products'}>{others.map((c) => <option key={c.hs_code} value={c.hs_code}>{c.name}</option>)}</optgroup>
          </select></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Goods go to</label>
            <select className="input" value={f.destination_country} onChange={set('destination_country')}>
              <option value="">Not sure yet</option>
              {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select></div>
          <div><label className="label">Repay within (days)</label><input className="input" type="number" min="1" max="1095" value={f.repay_days} onChange={set('repay_days')} placeholder="e.g. 90" /></div>
        </div>
        <div><label className="label">Purpose and supporting information</label>
          <textarea className="input" rows={3} required minLength={20} value={f.purpose} onChange={set('purpose')}
            placeholder="What the money is for, how it will be repaid, and anything that helps the lender decide. e.g. Confirmed order from a buyer in Nairobi for 30 t cocoa. Repaid from the buyer's payment." /></div>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Submit request'}</button>
      </form>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Your requests</h2>
        {rows.length === 0 && <EmptyState neutral title="No requests yet">Submit your first request on the left.</EmptyState>}
        <Paged items={rows} size={4} noun="requests">{(items, pager) => (<>{items.map((r) => (
          <div key={r.id} className="card flex items-center gap-4">
            <div className="font-serif text-xl font-semibold tabular-nums">${Number(r.amount_usd).toLocaleString()}</div>
            <div className="flex-1 text-sm">
              <div className="font-medium">{financeName(r) ?? 'Finance request'}</div>
              <div className="text-navy/70">{r.purpose}</div>
              <div className="mt-1 text-xs text-navy/60">{[r.order_confirmed && 'Confirmed order', r.hs_code && productName(r.hs_code), r.destination_country && `to ${countryName(r.destination_country)}`, r.repay_days && `${r.repay_days} days`].filter(Boolean).join(' · ')}</div>
              {r.order_details && <div className="mt-1 text-xs text-navy/60">Order: {r.order_details}</div>}
            </div>
            <div className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${r.status === 'open' ? 'bg-gold/25 text-gold-ink' : 'bg-navy/10 text-navy'}`}>{r.status}</div>
          </div>
        ))}{pager}</>)}</Paged>
      </div>
    </div>
    </div>
  )
}
