// The top of every business's dashboard: one slim line with who they are and their trust level.
// Presentation only. It reads the signed-in organisation and changes no data.
import { useAuth } from '../App'
import { ROLE_LABEL, TIER_LABEL } from '../supabase'

const ORDER = ['self_declared', 'documents_checked', 'registry_checked', 'field_verified']
const NEXT = {
  self_declared: 'Next: upload your ID and registration documents.',
  documents_checked: 'Next: OXL confirms your registration with the official registry.',
  registry_checked: 'Next: an OXL field officer visits your business.',
  field_verified: 'Top level reached.',
}

export default function DashboardBanner() {
  const { org } = useAuth()
  if (!org) return null
  const level = Math.max(0, ORDER.indexOf(org.verification_tier))
  const place = [org.city, org.country].filter(Boolean).join(', ')
  return (
    <section className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3" aria-label="Your account">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold leading-tight sm:text-3xl">{org.name}</h1>
        <p className="text-sm text-navy/70">{ROLE_LABEL[org.role]}{place ? ` · ${place}` : ''}</p>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-2.5" title={NEXT[org.verification_tier] ?? NEXT.self_declared}>
        <ol className="flex gap-1" aria-label="Trust level">
          {ORDER.map((t, i) => <li key={t} className={`h-2.5 w-6 rounded-full ${i <= level ? 'bg-terra' : 'bg-line'}`} />)}
        </ol>
        <div className="text-sm">
          <div className="font-medium">{TIER_LABEL[ORDER[level]]}</div>
          <div className="text-xs text-navy/60">{NEXT[org.verification_tier] ?? NEXT.self_declared}</div>
        </div>
      </div>
    </section>
  )
}
