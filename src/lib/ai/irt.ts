/**
 * Adaptive skill assessment — 2-parameter logistic IRT.
 *
 * Why not just ask "rate yourself 1-5"? Because self-report is the single
 * least reliable input in career tooling: students under-rate what they can do
 * and over-rate what they've only watched a tutorial about. MargDarshak treats
 * self-report as a *prior* and the adaptive quiz as *evidence*.
 *
 * Model:
 *   P(correct | θ) = c + (1 - c) / (1 + exp(-a(θ - b)))
 *   Fisher information I(θ) = a² · (P - c)² · (1 - P) / ((1 - c)² · P)
 *
 * Ability θ is estimated by EAP (expected a posteriori) over a fixed grid,
 * which is numerically stable with very few items — unlike raw MLE, which
 * diverges to ±∞ when a candidate gets everything right or everything wrong.
 *
 * Item selection is maximum-information at the current θ, round-robined across
 * the skills under test so one topic can't eat the whole budget.
 */

import { QUESTIONS_BY_SKILL, type Question } from "../data/questions";
import type { AssessmentAnswer } from "../types";

/** 4-option MCQ: a candidate who knows nothing still scores ~25%. */
export const GUESS = 0.25;

const GRID: number[] = (() => {
  const g: number[] = [];
  for (let t = -3.5; t <= 3.5 + 1e-9; t += 0.1) g.push(Number(t.toFixed(2)));
  return g;
})();

const PRIOR_MEAN = 0;
const PRIOR_SD = 1.1;

function normalPdf(x: number, mu: number, sd: number): number {
  const z = (x - mu) / sd;
  return Math.exp(-0.5 * z * z);
}

export function pCorrect(theta: number, q: Pick<Question, "a" | "b">): number {
  const logistic = 1 / (1 + Math.exp(-q.a * (theta - q.b)));
  return GUESS + (1 - GUESS) * logistic;
}

export function information(theta: number, q: Pick<Question, "a" | "b">): number {
  const p = pCorrect(theta, q);
  const num = q.a * q.a * Math.pow(p - GUESS, 2) * (1 - p);
  const den = Math.pow(1 - GUESS, 2) * p;
  return den === 0 ? 0 : num / den;
}

export interface Ability {
  theta: number;
  se: number;
  level: number;
  items: number;
}

/**
 * EAP estimate of θ with an optional informative prior derived from the
 * student's self-report (so the first question isn't a coin flip).
 */
export function estimateAbility(
  responses: { q: Pick<Question, "a" | "b">; correct: boolean }[],
  priorTheta = PRIOR_MEAN,
  priorSd = PRIOR_SD,
): Ability {
  let wsum = 0;
  let msum = 0;
  const post: number[] = [];

  for (const t of GRID) {
    let lik = normalPdf(t, priorTheta, priorSd);
    for (const r of responses) {
      const p = pCorrect(t, r.q);
      lik *= r.correct ? p : 1 - p;
    }
    post.push(lik);
    wsum += lik;
    msum += lik * t;
  }

  if (wsum === 0) {
    return { theta: priorTheta, se: priorSd, level: thetaToLevel(priorTheta), items: responses.length };
  }

  const theta = msum / wsum;
  let varSum = 0;
  for (let i = 0; i < GRID.length; i++) {
    varSum += post[i] * Math.pow(GRID[i] - theta, 2);
  }
  const se = Math.sqrt(varSum / wsum);

  return {
    theta: Number(theta.toFixed(3)),
    se: Number(se.toFixed(3)),
    level: thetaToLevel(theta),
    items: responses.length,
  };
}

/**
 * Map θ (logit scale, ~[-3, 3]) onto the 0-100 proficiency scale the rest of
 * the product speaks. θ = 0 is an average student → 50. θ = +2 → ~88.
 */
export function thetaToLevel(theta: number): number {
  const level = 100 / (1 + Math.exp(-0.95 * theta));
  return Math.round(Math.max(2, Math.min(98, level)));
}

export function levelToTheta(level: number): number {
  const clamped = Math.max(3, Math.min(97, level));
  return Math.log(clamped / (100 - clamped)) / 0.95;
}

// --------------------------------------------------------------- selection

export interface AdaptiveState {
  /** Skills under test, in rotation order. */
  skillIds: string[];
  asked: string[];
  answers: AssessmentAnswer[];
  budget: number;
  /** Self-reported priors, skillId -> level 0-100. */
  priors: Record<string, number>;
}

export function abilitiesFrom(state: AdaptiveState): Record<string, Ability> {
  const out: Record<string, Ability> = {};
  for (const skillId of state.skillIds) {
    const items = state.answers.filter((a) => a.skillId === skillId);
    const responses = items
      .map((a) => {
        const q = (QUESTIONS_BY_SKILL[skillId] ?? []).find((qq) => qq.id === a.questionId);
        return q ? { q, correct: a.correct } : null;
      })
      .filter(Boolean) as { q: Question; correct: boolean }[];
    const prior = state.priors[skillId];
    out[skillId] = estimateAbility(
      responses,
      prior === undefined ? PRIOR_MEAN : levelToTheta(prior),
      prior === undefined ? PRIOR_SD : 1.25,
    );
  }
  return out;
}

/**
 * Standard error below which we stop testing a skill.
 *
 * Calibrated against real runs, not picked for looks: with 4-option items and
 * a 0.25 guessing floor, posterior SE settles around 0.95-1.10 after two
 * items and reaches ~0.85 after three or four consistent ones. The original
 * 0.52 was unreachable inside the item budget, which meant the "stops early"
 * behaviour never actually fired — the test always just ran to its cap.
 */
const SE_TARGET = 0.85;
const MIN_ITEMS_PER_SKILL = 2;
const MAX_ITEMS_PER_SKILL = 5;

export interface NextItem {
  question: Question;
  skillId: string;
  /** Diagnostics we surface in the UI so the adaptivity is visible. */
  info: number;
  theta: number;
  se: number;
  index: number;
  total: number;
}

export function selectNext(state: AdaptiveState): NextItem | null {
  if (state.answers.length >= state.budget) return null;
  const abilities = abilitiesFrom(state);
  const askedSet = new Set(state.asked);

  // Which skills still need evidence?
  const candidates = state.skillIds.filter((s) => {
    const a = abilities[s];
    const pool = (QUESTIONS_BY_SKILL[s] ?? []).filter((q) => !askedSet.has(q.id));
    if (pool.length === 0) return false;
    if (a.items < MIN_ITEMS_PER_SKILL) return true;
    if (a.items >= MAX_ITEMS_PER_SKILL) return false;
    return a.se > SE_TARGET;
  });

  if (candidates.length === 0) return null;

  // Prefer the skill we know least about (highest SE), then fewest items asked.
  candidates.sort((x, y) => {
    const ax = abilities[x];
    const ay = abilities[y];
    if (ax.items !== ay.items) return ax.items - ay.items;
    return ay.se - ax.se;
  });

  const skillId = candidates[0];
  const theta = abilities[skillId].theta;
  const pool = (QUESTIONS_BY_SKILL[skillId] ?? []).filter((q) => !askedSet.has(q.id));

  let best = pool[0];
  let bestInfo = -Infinity;
  for (const q of pool) {
    const info = information(theta, q);
    if (info > bestInfo) {
      bestInfo = info;
      best = q;
    }
  }

  return {
    question: best,
    skillId,
    info: Number(bestInfo.toFixed(3)),
    theta: Number(theta.toFixed(2)),
    se: abilities[skillId].se,
    index: state.answers.length + 1,
    total: state.budget,
  };
}

/**
 * Blend verified quiz ability with prior (self-report / resume) evidence.
 * Precision-weighted: the quiz dominates as its standard error shrinks.
 */
export function blendLevels(
  priorLevel: number,
  priorConfidence: number,
  quiz: Ability | undefined,
): { level: number; confidence: number; verified: boolean } {
  if (!quiz || quiz.items === 0) {
    return { level: Math.round(priorLevel), confidence: priorConfidence, verified: false };
  }
  // Convert SE to a precision weight; SE 0.3 -> strong, SE 1.2 -> weak.
  const quizPrecision = 1 / Math.max(0.09, quiz.se * quiz.se);
  const priorPrecision = Math.max(0.15, priorConfidence * 1.6);
  const total = quizPrecision + priorPrecision;
  const level = (quiz.level * quizPrecision + priorLevel * priorPrecision) / total;
  const confidence = Math.min(0.97, 0.45 + quizPrecision / (quizPrecision + 2.2) * 0.5 + quiz.items * 0.02);
  return {
    level: Math.round(Math.max(2, Math.min(98, level))),
    confidence: Number(confidence.toFixed(2)),
    verified: true,
  };
}
