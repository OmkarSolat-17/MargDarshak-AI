import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { buildPrepPlan } from "@/lib/ai/prep";
import { rankRoles } from "@/lib/ai/match";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const roleId = req.nextUrl.searchParams.get("roleId");

  return withSession(req, ({ userId }) => {
    const profile = getProfile(userId) ?? emptyProfile(userId);
    const target = roleId ?? profile.targetRoleId ?? rankRoles(profile, 1)[0]?.roleId;
    if (!target) return { ok: false, error: "Pick a target role first." };

    const plan = buildPrepPlan(profile, target);
    return plan ? { ok: true, plan } : { ok: false, error: "Unknown role." };
  });
}
