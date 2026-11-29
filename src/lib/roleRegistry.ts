/**
 * Role resolution across the built-in taxonomy and a student's own
 * AI-synthesised roles.
 *
 * Synthesised roles are stored on the profile rather than in a global table,
 * so one student's custom "Robotics Perception Engineer" never leaks into
 * anyone else's career map — and so the whole engine stays a pure function of
 * (profile, roleId).
 */

import { ROLES, ROLE_BY_ID, type Role } from "./data/roles";
import type { Profile } from "./types";

export function customRoles(profile: Profile): Role[] {
  return profile.customRoles ?? [];
}

/** Every role this student can be matched against, custom ones first. */
export function allRolesFor(profile: Profile): Role[] {
  return [...customRoles(profile), ...ROLES];
}

export function resolveRole(profile: Profile, roleId: string): Role | undefined {
  return customRoles(profile).find((r) => r.id === roleId) ?? ROLE_BY_ID.get(roleId);
}

export function isCustom(profile: Profile, roleId: string): boolean {
  return customRoles(profile).some((r) => r.id === roleId);
}
