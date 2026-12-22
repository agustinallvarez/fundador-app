import { NextResponse, type NextRequest } from "next/server";
import { isDemo } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

// Team invite links (thefundador.com/j/<code>) open the idea's page in discover.
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let slug: string | null = null;
  if (isDemo) slug = code.replace(/-[a-z0-9]+$/, "");
  else {
    const { data } = await createServiceClient().from("ideas").select("slug").eq("invite_code", code).maybeSingle();
    slug = data?.slug ?? null;
  }
  return NextResponse.redirect(new URL(slug ? `/discover/${slug}` : "/discover", request.url));
}
