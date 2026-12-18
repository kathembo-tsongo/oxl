// OXL — admin-impersonate
// Lets signed-in OXL staff (with the two-step check passed) switch into a business's account to see what it sees.
// It returns a one-time sign-in token for one user of that business; the browser swaps its session with it.
// Every use is written to public.admin_impersonations. Staff accounts can never be entered this way.
//
// Deploy:  npx supabase functions deploy admin-impersonate
// Call:    supabase.functions.invoke('admin-impersonate', { body: { org_id } })

import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const auth = req.headers.get("Authorization");
  if (!auth) return json({ ok: false, error: "Sign in first" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });

  // is_oxl_admin() already requires the two-step (aal2) session when that setting is on
  const { data: isAdmin } = await asUser.rpc("is_oxl_admin");
  if (isAdmin !== true) return json({ ok: false, error: "OXL staff only" }, 403);
  const { data: me } = await asUser.auth.getUser();
  if (!me?.user) return json({ ok: false, error: "Sign in first" }, 401);

  let orgId: string | null = null;
  try { orgId = (await req.json()).org_id ?? null; } catch { /* no body */ }
  if (!orgId) return json({ ok: false, error: "Choose a business" }, 400);

  const svc = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: org } = await svc.from("organisations").select("id, name").eq("id", orgId).maybeSingle();
  if (!org) return json({ ok: false, error: "Business not found" }, 404);

  // The business's oldest non-staff user
  const { data: people } = await svc.from("profiles").select("id, is_oxl_admin, created_at").eq("org_id", orgId).order("created_at");
  const target = (people ?? []).find((p) => !p.is_oxl_admin);
  if (!target) return json({ ok: false, error: "This business has no regular user to sign in as" }, 404);
  if (target.id === me.user.id) return json({ ok: false, error: "That is your own account" }, 400);

  const { data: u, error: uErr } = await svc.auth.admin.getUserById(target.id);
  const email = u?.user?.email;
  if (uErr || !email) return json({ ok: false, error: "The user has no email address" }, 404);

  const { data: link, error: lErr } = await svc.auth.admin.generateLink({ type: "magiclink", email });
  const token_hash = link?.properties?.hashed_token;
  if (lErr || !token_hash) return json({ ok: false, error: lErr?.message ?? "Could not create the sign-in" }, 500);

  // Record it before handing over the token; if the log fails, nothing is handed over
  const { error: logErr } = await svc.from("admin_impersonations").insert({ admin_user_id: me.user.id, target_user_id: target.id, org_id: orgId });
  if (logErr) return json({ ok: false, error: "Could not write the audit log: " + logErr.message }, 500);

  return json({ ok: true, token_hash, org_name: org.name });
});
