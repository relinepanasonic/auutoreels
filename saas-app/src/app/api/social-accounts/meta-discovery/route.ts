import { NextResponse } from "next/server";
import { resolveMetaSuiteToken } from "@/lib/meta-token";

const GRAPH_BASE = "https://graph.facebook.com/v22.0";

export interface DiscoveredMetaAccount {
  igId: string;
  username: string;
  pageName: string;
  pageId: string;
}

/**
 * Lists all Instagram Business accounts accessible under the shared
 * Prof Business Meta Suite System User token so users can connect any
 * client workspace in 1 click without ever pasting an access token.
 */
export async function GET() {
  const token = await resolveMetaSuiteToken();
  if (!token) {
    return NextResponse.json({
      hasMasterToken: false,
      accounts: [],
    });
  }

  try {
    const res = await fetch(
      `${GRAPH_BASE}/me/accounts?fields=name,instagram_business_account{id,username}&limit=50&access_token=${encodeURIComponent(token)}`,
      { cache: "no-store" }
    );
    const json = await res.json();
    if (!res.ok) {
      return NextResponse.json({
        hasMasterToken: true,
        accounts: [],
        warning: json?.error?.message || "Could not list Meta Business Suite accounts",
      });
    }

    const accounts: DiscoveredMetaAccount[] = [];
    for (const page of json.data || []) {
      const ig = page.instagram_business_account;
      if (ig?.id) {
        accounts.push({
          igId: String(ig.id),
          username: ig.username ? `@${ig.username}` : page.name,
          pageName: page.name || "",
          pageId: String(page.id || ""),
        });
      }
    }

    return NextResponse.json({
      hasMasterToken: true,
      accounts,
    });
  } catch (err) {
    return NextResponse.json({
      hasMasterToken: true,
      accounts: [],
      warning: err instanceof Error ? err.message : "Meta discovery failed",
    });
  }
}
