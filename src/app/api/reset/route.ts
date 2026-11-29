import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { deleteUser, saveProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return withSession(req, ({ userId }) => {
    deleteUser(userId);
    const fresh = emptyProfile(userId);
    saveProfile(fresh);
    return { ok: true, profile: fresh };
  });
}
