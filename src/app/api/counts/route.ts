import { NextResponse } from "next/server";
import { SKILLS } from "@/lib/data/skills";
import { ROLES } from "@/lib/data/roles";
import { QUESTIONS, TESTABLE_SKILLS } from "@/lib/data/questions";
import { PROJECTS } from "@/lib/data/projects";
import { RESOURCES } from "@/lib/data/resources";

export const dynamic = "force-dynamic";

/**
 * Data-integrity audit. Every id referenced by a role, project, resource or
 * question must exist in the skill graph — a dangling id silently degrades a
 * recommendation rather than throwing, so we check it explicitly.
 */
export async function GET() {
  const ids = new Set(SKILLS.map((s) => s.id));
  const roleIds = new Set(ROLES.map((r) => r.id));
  const uniq = (xs: string[]) => [...new Set(xs)];

  const problems = {
    badRoleSkillRefs: uniq(ROLES.flatMap((r) => r.skills.map((x) => x.skillId)).filter((id) => !ids.has(id))),
    badProjectSkills: uniq(PROJECTS.flatMap((p) => p.skills).filter((id) => !ids.has(id))),
    badResourceSkills: uniq(RESOURCES.flatMap((p) => p.skills).filter((id) => !ids.has(id))),
    badPrereqs: uniq(SKILLS.flatMap((s) => s.prereqs).filter((id) => !ids.has(id))),
    badProjectRoles: uniq(PROJECTS.flatMap((p) => p.roles).filter((id) => !roleIds.has(id))),
    badQuestionSkills: uniq(QUESTIONS.map((q) => q.skillId).filter((id) => !ids.has(id))),
    duplicateSkillIds: uniq(SKILLS.map((s) => s.id).filter((v, i, a) => a.indexOf(v) !== i)),
    duplicateQuestionIds: uniq(QUESTIONS.map((q) => q.id).filter((v, i, a) => a.indexOf(v) !== i)),
    malformedQuestions: QUESTIONS.filter(
      (q) => q.answer < 0 || q.answer >= q.options.length || q.options.length < 2,
    ).map((q) => q.id),
    rolesWithoutProjects: ROLES.filter((r) => !PROJECTS.some((p) => p.roles.includes(r.id))).map((r) => r.id),
    skillsWithoutResources: uniq(
      SKILLS.filter((s) => !RESOURCES.some((r) => r.skills.includes(s.id))).map((s) => s.id),
    ),
  };

  return NextResponse.json({
    counts: {
      skills: SKILLS.length,
      roles: ROLES.length,
      questions: QUESTIONS.length,
      testableSkills: TESTABLE_SKILLS.length,
      projects: PROJECTS.length,
      resources: RESOURCES.length,
      aliasEntries: SKILLS.reduce((s, k) => s + 1 + k.aliases.length, 0),
      prereqEdges: SKILLS.reduce((s, k) => s + k.prereqs.length, 0),
      roleSkillRequirements: ROLES.reduce((s, r) => s + r.skills.length, 0),
    },
    ok: Object.values(problems).every((v) => v.length === 0),
    problems,
  });
}
