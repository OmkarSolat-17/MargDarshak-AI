import type { Resource } from "./data/resources";

export type EvidenceSource = "self" | "resume" | "github" | "quiz" | "project";

export interface SkillState {
  skillId: string;
  /** Blended 0-100 proficiency estimate. */
  level: number;
  /** 0-1 — how much we trust the estimate. Quiz evidence dominates. */
  confidence: number;
  /** Per-source raw signals, kept so the UI can show self-report vs verified. */
  sources: Partial<Record<EvidenceSource, number>>;
  /** Short quotes / repo names that justify the estimate. */
  evidence: string[];
  verified: boolean;
}

export interface EducationInfo {
  degree: string;
  branch: string;
  gradYear: number;
  institute?: string;
  cgpa?: string;
}

export interface Profile {
  id: string;
  name: string;
  email?: string;
  education: EducationInfo;
  /** Study hours the student can realistically commit each week. */
  hoursPerWeek: number;
  /** Planning horizon in weeks. */
  horizonWeeks: number;
  interests: string[];
  targetRoleId: string | null;
  resumeText?: string;
  githubUsername?: string;
  skills: Record<string, SkillState>;
  /** AI-synthesised roles this student created for careers outside our taxonomy. */
  customRoles?: import("./data/roles").Role[];
  createdAt: number;
  updatedAt: number;
  onboarded: boolean;
}

export interface AssessmentAnswer {
  questionId: string;
  skillId: string;
  chosen: number;
  correct: boolean;
  ms: number;
}

export interface AssessmentResult {
  id: string;
  startedAt: number;
  finishedAt: number;
  answers: AssessmentAnswer[];
  /** skillId -> { theta, se, level } */
  abilities: Record<string, { theta: number; se: number; level: number; items: number }>;
}

export interface MatchComponent {
  label: string;
  score: number;
  weight: number;
}

export interface MatchDriver {
  skillId: string;
  name: string;
  weight: number;
  level: number;
  target: number;
  /** Signed contribution to the match score, in percentage points. */
  contribution: number;
}

export interface RoleMatch {
  roleId: string;
  /** Combined ordering score: 0.65·fit + 0.35·readiness. */
  score: number;
  /** Is this the right direction for you? A beginner can score high. */
  fit: number;
  /** How far along the hiring bar are you? */
  readiness: number;
  stageId: string;
  stageLabel: string;
  quadrant: "pursue-now" | "build-toward" | "quick-win" | "not-for-you";
  components: MatchComponent[];
  strengths: MatchDriver[];
  blockers: MatchDriver[];
  coverage: number;
  blockerPenalty: number;
  hoursToReady: number;
  weeksToReady: number;
  /** Human explanation of why this rank. */
  rationale: string;
  confidence: number;
}

export type GapTier = "critical" | "important" | "polish";

export interface SkillGap {
  skillId: string;
  name: string;
  category: string;
  /** Technical gaps gate a screen; professional ones shape the offer. */
  kind: "technical" | "professional";
  weight: number;
  current: number;
  target: number;
  deficit: number;
  hours: number;
  priority: number;
  tier: GapTier;
  verified: boolean;
  blockedBy: string[];
  why: string;
}

export interface PlanSkill {
  skillId: string;
  name: string;
  category: string;
  fromLevel: number;
  toLevel: number;
  hours: number;
  tier: GapTier;
  isPrereq: boolean;
  /** True when the horizon only allows partial progress on this skill. */
  partial?: boolean;
  resources: Resource[];
}

export interface PlanPhase {
  index: number;
  title: string;
  goal: string;
  outcome: string;
  startWeek: number;
  endWeek: number;
  hours: number;
  skills: PlanSkill[];
  projectIds: string[];
}

export interface PlannedProject {
  projectId: string;
  phaseIndex: number;
  coveredSkills: string[];
  /** Share of remaining gap priority this project exercises. */
  coverageShare: number;
  hours: number;
}

export interface WeekPlan {
  week: number;
  focusSkillIds: string[];
  hours: number;
  tasks: { id: string; label: string; hours: number; kind: "learn" | "practice" | "build" | "prove" }[];
}

export interface Roadmap {
  roleId: string;
  roleTitle: string;
  generatedAt: number;
  hoursPerWeek: number;
  totalHours: number;
  totalWeeks: number;
  phases: PlanPhase[];
  projects: PlannedProject[];
  criticalPath: string[];
  weeks: WeekPlan[];
  narrative: string;
  /**
   * What the student's stated horizon actually achieves, and what is honestly
   * left over afterwards.
   */
  horizon: {
    weeks: number;
    stageNow: string;
    stageAtEnd: string;
    /** Does the horizon lift them into a new stage at all? */
    lifts: boolean;
    unlocks: string;
    deferred: { skillId: string; name: string; hours: number }[];
    weeksForEverything: number;
    overCapacity: boolean;
  };
  /** Set when an LLM enriched the narrative. */
  enrichedBy?: string;
}

export interface ReadinessBreakdown {
  score: number;
  band: "Explorer" | "Foundation" | "Building" | "Interview-Ready" | "Offer-Ready";
  components: { key: string; label: string; score: number; weight: number; detail: string }[];
  nextBestAction: string;
}

export interface ProgressState {
  completedTasks: string[];
  completedProjects: string[];
  history: { t: number; readiness: number; coverage: number }[];
  /** Plan snapshots, used to show the student what changed and why. */
  snapshots?: import("./ai/diff").PlanSnapshot[];
}

export interface ExtractedEvidence {
  skillId: string;
  name: string;
  level: number;
  confidence: number;
  /** Where in the text we saw it. */
  snippet: string;
  method: "lexical" | "semantic" | "repo-language" | "repo-topic";
}
