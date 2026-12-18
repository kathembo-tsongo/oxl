// "Sign in as" for OXL staff. The staff session is kept for this browser tab only, so "Back to admin" restores it.
import { supabase } from './supabase'

const KEY = 'oxl_admin_return'

export function impersonating() {
  try { const v = sessionStorage.getItem(KEY); return v ? JSON.parse(v) : null } catch { return null }
}

export async function signInAs(orgId) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Sign in again first.')
  const { data, error } = await supabase.functions.invoke('admin-impersonate', { body: { org_id: orgId } })
  if (error) {
    let msg = error.message
    try { const b = await error.context?.json?.(); if (b?.error) msg = b.error } catch { /* keep the generic message */ }
    throw new Error(msg)
  }
  if (!data?.ok) throw new Error(data?.error ?? 'Could not sign in as this business.')
  // Keep the staff session so we can come back to it, then switch
  sessionStorage.setItem(KEY, JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token, org_name: data.org_name }))
  const { error: vErr } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' })
  if (vErr) { sessionStorage.removeItem(KEY); throw new Error(vErr.message) }
  window.location.assign('/')
}

export async function backToAdmin() {
  const saved = impersonating()
  sessionStorage.removeItem(KEY)
  if (!saved) { await supabase.auth.signOut(); return }
  const { error } = await supabase.auth.setSession({ access_token: saved.access_token, refresh_token: saved.refresh_token })
  if (error) { await supabase.auth.signOut(); return } // the staff session expired: sign in again
  window.location.assign('/admin')
}

export function forgetImpersonation() { try { sessionStorage.removeItem(KEY) } catch { /* ignore */ } }
