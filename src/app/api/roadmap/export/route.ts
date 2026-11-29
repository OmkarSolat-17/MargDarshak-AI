import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { resolveSession, COOKIE } from "@/lib/session";
import { getProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { generateRoadmap, roadmapToMarkdown } from "@/lib/ai/planner";
import { resolveRole } from "@/lib/roleRegistry";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = resolveSession(req);
  const profile = getProfile(session.userId) ?? emptyProfile(session.userId);
  const roleId = req.nextUrl.searchParams.get("roleId") ?? profile.targetRoleId;

  if (!roleId || !resolveRole(profile, roleId)) {
    return NextResponse.json({ error: "No target role set." }, { status: 400 });
  }

  const roadmap = generateRoadmap(profile, roleId);
  const md = roadmapToMarkdown(roadmap, profile);
  const slug = `${(profile.name || "margdarshak").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${roleId}-roadmap.md`;

  const res = new NextResponse(md, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="${slug}"`,
    },
  });
  res.cookies.set(COOKIE, session.userId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 31536000 });
  return res;
}
