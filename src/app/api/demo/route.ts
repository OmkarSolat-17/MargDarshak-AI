import type { NextRequest } from "next/server";
import { withSession, SEED_COOKIE } from "@/lib/session";
import { seedDemo } from "@/lib/demoSeed";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return withSession(req, ({ userId }) => seedDemo(userId), {
    // Marks the session as demo-seeded so any serverless instance can rebuild
    // it. Real users who import their own resume never get this cookie.
    extraCookies: [{ name: SEED_COOKIE, value: "demo" }],
  });
}
