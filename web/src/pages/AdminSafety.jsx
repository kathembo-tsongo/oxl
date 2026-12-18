// OXL staff: safety signals and problem reports (Richmond, 13 Nov 2026).
// Signals come from automatic checks (prices far below the market, ID names that do not match, documents the AI
// flagged, pinned locations in another country) and from users' reports. Confirming one can place a safety alert,
// which every business in an open deal with that party is told about at once; a high alert also stops new matches.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { REPORT_CATEGORY, SafetyBadge } from '../components/Safety'
import { PageHeader, EmptyState } from '../components/Page'
import Pager, { usePaged } from '../components/Pager'

const SEV = { high: 'bg-red-100 text-red-800', medium: 'bg-amber-100 text-amber-800', low: 'bg-gray-100 text-navy/70' }
const KIND = { price_far_below_market: 'Price far below the market', id_name_mismatch: 'Name on ID does not match', document_red_flags: 'Document flagged by the AI',
  location_inconsistent: 'Location does not match', reported_by_users: 'Reported by users' }

const TABS = [['signals', 'Signals'], ['reports', 'Reports'], ['alerts', 'Alerts']]
const when = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

// One list at a time, one item at a time: pick from the short list on the left, decide on the right.
export default function AdminSafety() {
  const [flags, setFlags] = useState([])
  const [reports, setReports] = useState([])
  const [alerts, setAlerts] = useState([])
  const [notes, setNotes] = useState({})
  const [msg, setMsg] = useState(null)
  const [tab, setTab] = useState('signals')
  const [picked, setPicked] = useState({ signals: null, reports: null })
  const load = () => {
    supabase.from('risk_flags').select('*, org:organisations(id, name, country, safety_alert)').eq('status', 'open')
      .order('created_at', { ascending: false }).then(({ data }) => setFlags((data ?? []).sort((a, b) => ['high', 'medium', 'low'].indexOf(a.severity) - ['high', 'medium', 'low'].indexOf(b.severity))))
    supabase.from('problem_reports').select('*, reporter:organisations!problem_reports_reporter_org_id_fkey(name), reported:organisations!problem_reports_reported_org_id_fkey(id, name)')
      .in('status', ['new', 'investigating']).order('created_at', { ascending: false }).then(({ data }) => setReports(data ?? []))
    supabase.from('organisations').select('id, name, country, safety_alert, safety_alert_note').not('safety_alert', 'is', null).then(({ data }) => setAlerts(data ?? []))
  }
  useEffect(() => { load() }, [])
  const note = (id) => notes[id]?.trim() || null
  async function run(p, ok) { setMsg(null); const { error } = await p; setMsg(error ? { err: error.message } : { ok }); load() }
  const counts = { signals: flags.length, reports: reports.length, alerts: alerts.length }
  const tone = { signals: 'bg-amber-500', reports: 'bg-amber-500', alerts: 'bg-red-600' }

  const fp = usePaged(flags, 6), rp = usePaged(reports, 6), ap = usePaged(alerts, 6)
  const flag = flags.find((f) => f.id === picked.signals) ?? fp.items[0]
  const report = reports.find((r) => r.id === picked.reports) ?? rp.items[0]

  return (
    <div className="space-y-5">
      <PageHeader title="Safety" subtitle="Automatic signals and users' reports. A safety alert is shown on the business and sent to everyone in an open deal with it; a high alert also stops new matches." />
      <nav className="flex flex-wrap gap-2" role="tablist" aria-label="Safety sections">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium ${tab === k ? 'border-navy bg-navy text-white' : 'border-line bg-white hover:border-navy/40'}`}>
            {label}<span className={`rounded-full px-2 text-xs font-semibold ${counts[k] ? `${tone[k]} text-white` : tab === k ? 'bg-white/20' : 'bg-line text-navy/60'}`}>{counts[k]}</span>
          </button>
        ))}
      </nav>
      {msg && <p className={`text-sm ${msg.err ? 'text-red-700' : 'text-leaf'}`}>{msg.err ?? msg.ok}</p>}

      {tab === 'signals' && (flags.length === 0
        ? <EmptyState title="No open signals">Automatic checks have nothing to flag right now.</EmptyState>
        : (
          <div className="grid gap-4 lg:grid-cols-[21rem_1fr] lg:items-start">
            <div className="card !p-0">
              <ul className="divide-y divide-line">
                {fp.items.map((f) => (
                  <li key={f.id}>
                    <button onClick={() => setPicked({ ...picked, signals: f.id })} aria-current={flag?.id === f.id}
                      className={`w-full px-4 py-3 text-left hover:bg-cream ${flag?.id === f.id ? 'bg-cream' : ''}`}>
                      <div className="flex items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SEV[f.severity]}`}>{f.severity}</span><span className="text-xs text-navy/50">{when(f.updated_at)}</span></div>
                      <div className="mt-1 text-sm font-medium">{KIND[f.kind] ?? f.kind}</div>
                      <div className="truncate text-xs text-navy/60">{f.org?.name} ({f.org?.country})</div>
                    </button>
                  </li>))}
              </ul>
              <Pager paged={fp} noun="signals" className="border-t border-line" />
            </div>
            {flag && (
              <div className="card space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SEV[flag.severity]}`}>{flag.severity}</span>
                  <h3 className="text-lg font-semibold">{KIND[flag.kind] ?? flag.kind}</h3>
                  <SafetyBadge alert={flag.org?.safety_alert} />
                </div>
                <p className="text-sm"><Link className="font-medium text-terra hover:underline" to={`/report/${flag.org?.id}`}>{flag.org?.name}</Link> ({flag.org?.country}) · {flag.source === 'report' ? 'from reports' : 'automatic'} · {new Date(flag.updated_at).toLocaleString()}</p>
                <p className="max-h-56 overflow-y-auto rounded-lg bg-cream p-3 text-sm text-navy/80">{flag.detail}</p>
                <input className="input" placeholder="Note (kept on record; sent with an alert)" value={notes[flag.id] ?? ''} onChange={(e) => setNotes({ ...notes, [flag.id]: e.target.value })} />
                <div className="flex flex-wrap gap-2">
                  <button className="btn-ghost" onClick={() => run(supabase.rpc('review_risk_flag', { p_flag: flag.id, p_confirm: false, p_alert: null, p_note: note(flag.id) }), 'Signal dismissed.')}>Dismiss</button>
                  <button className="btn-ghost" onClick={() => run(supabase.rpc('review_risk_flag', { p_flag: flag.id, p_confirm: true, p_alert: null, p_note: note(flag.id) }), 'Signal confirmed, no alert.')}>Confirm, no alert</button>
                  <button className="btn-ghost text-amber-800" onClick={() => run(supabase.rpc('review_risk_flag', { p_flag: flag.id, p_confirm: true, p_alert: 'caution', p_note: note(flag.id) }), 'Caution alert placed; counterparties told.')}>Caution alert</button>
                  <button className="btn-ghost text-red-700" onClick={() => run(supabase.rpc('review_risk_flag', { p_flag: flag.id, p_confirm: true, p_alert: 'high', p_note: note(flag.id) }), 'High alert placed; counterparties told and matching stopped.')}>High alert</button>
                </div>
              </div>)}
          </div>))}

      {tab === 'reports' && (reports.length === 0
        ? <EmptyState title="No open reports">Problems reported by users appear here.</EmptyState>
        : (
          <div className="grid gap-4 lg:grid-cols-[21rem_1fr] lg:items-start">
            <div className="card !p-0">
              <ul className="divide-y divide-line">
                {rp.items.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => setPicked({ ...picked, reports: r.id })} aria-current={report?.id === r.id}
                      className={`w-full px-4 py-3 text-left hover:bg-cream ${report?.id === r.id ? 'bg-cream' : ''}`}>
                      <div className="flex items-center gap-2 text-xs text-navy/50"><span className="capitalize">{r.status}</span><span>{when(r.created_at)}</span></div>
                      <div className="mt-1 text-sm font-medium">{REPORT_CATEGORY[r.category] ?? r.category}</div>
                      <div className="truncate text-xs text-navy/60">about {r.reported?.name}</div>
                    </button>
                  </li>))}
              </ul>
              <Pager paged={rp} noun="reports" className="border-t border-line" />
            </div>
            {report && (
              <div className="card space-y-3">
                <h3 className="text-lg font-semibold">{REPORT_CATEGORY[report.category] ?? report.category}</h3>
                <p className="text-sm">about <Link className="font-medium text-terra hover:underline" to={`/report/${report.reported?.id}`}>{report.reported?.name}</Link> · from {report.reporter?.name} · {report.status} · {new Date(report.created_at).toLocaleString()}</p>
                <p className="max-h-56 overflow-y-auto rounded-lg bg-cream p-3 text-sm text-navy/80">{report.description}</p>
                <input className="input" placeholder="Note to the reporter" value={notes[report.id] ?? ''} onChange={(e) => setNotes({ ...notes, [report.id]: e.target.value })} />
                <div className="flex flex-wrap gap-2">
                  {report.status === 'new' && <button className="btn-ghost" onClick={() => run(supabase.rpc('update_problem_report', { p_report: report.id, p_status: 'investigating', p_note: note(report.id) }), 'Marked as investigating; reporter told.')}>Investigating</button>}
                  <button className="btn-ghost" onClick={() => run(supabase.rpc('update_problem_report', { p_report: report.id, p_status: 'resolved', p_note: note(report.id) }), 'Resolved; reporter told.')}>Resolved</button>
                  <button className="btn-ghost" onClick={() => run(supabase.rpc('update_problem_report', { p_report: report.id, p_status: 'dismissed', p_note: note(report.id) }), 'Dismissed; reporter told.')}>Dismiss</button>
                </div>
              </div>)}
          </div>))}

      {tab === 'alerts' && (alerts.length === 0
        ? <EmptyState title="No active alerts">An alert you place on a business appears here.</EmptyState>
        : (
          <div className="card !p-0">
            <ul className="divide-y divide-line">
              {ap.items.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <SafetyBadge alert={o.safety_alert} /><Link className="font-medium hover:underline" to={`/report/${o.id}`}>{o.name}</Link>
                  <span className="min-w-[10rem] flex-1 text-navy/60">{o.safety_alert_note}</span>
                  {o.safety_alert === 'caution' && <button className="btn-ghost py-1 text-red-700" onClick={() => run(supabase.rpc('set_safety_alert', { p_org: o.id, p_alert: 'high', p_note: o.safety_alert_note }), 'Raised to high.')}>Raise to high</button>}
                  <button className="btn-ghost py-1" onClick={() => run(supabase.rpc('set_safety_alert', { p_org: o.id, p_alert: null, p_note: null }), 'Alert lifted; counterparties told.')}>Lift alert</button>
                </li>))}
            </ul>
            <Pager paged={ap} noun="alerts" className="border-t border-line" />
          </div>))}
    </div>
  )
}
