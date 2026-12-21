import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { resolveMetaSuiteToken } from "@/lib/meta-token";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ accounts: [], mode: "demo", hasMasterMetaToken: false });
  }

  const sb = getSupabaseAdmin();
  let q = sb
    .from("social_accounts")
    .select("id, client_id, platform, account_id, account_name, is_active, token_expires_at, created_at")
    .order("created_at", { ascending: false });

  if (clientId) q = q.eq("client_id", clientId);

  const [{ data, error }, masterToken] = await Promise.all([q, resolveMetaSuiteToken()]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ accounts: data || [], hasMasterMetaToken: Boolean(masterToken) });
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const body = await req.json();
  const { client_id, platform, account_id, account_name } = body;
  let access_token = typeof body.access_token === "string" ? body.access_token.trim() : "";

  if (!client_id || !platform || !account_id) {
    return NextResponse.json(
      { error: "client_id, platform, and account_id are required." },
      { status: 400 }
    );
  }

  // Auto-attach shared Prof Business Meta Suite System User token for Instagram & Facebook
  if (!access_token && (platform === "instagram" || platform === "facebook")) {
    const master = await resolveMetaSuiteToken();
    if (!master) {
      return NextResponse.json(
        {
          error:
            "Prof Business Meta Suite token belum tersimpan di server. Tambahkan META_SYSTEM_USER_TOKEN di Vercel atau masukkan token pertama kali.",
        },
        { status: 400 }
      );
    }
    access_token = master;
  }

  if (!access_token) {
    return NextResponse.json(
      { error: "access_token is required for this platform." },
      { status: 400 }
    );
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("social_accounts")
    .upsert(
      {
        client_id,
        platform,
        account_id: String(account_id).trim(),
        account_name: account_name ? String(account_name).trim() : String(account_id).trim(),
        access_token,
        is_active: true,
      },
      { onConflict: "client_id,platform,account_id" }
    )
    .select("id, client_id, platform, account_id, account_name, is_active, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ account: data }, { status: 201 });
}

export async function DELETE(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const sb = getSupabaseAdmin();
  const { error } = await sb.from("social_accounts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
