/**
 * The problem statement's own worked examples, wired up as one-click presets.
 *
 * These are the three scenarios printed in the hackathon brief. Each loads the
 * exact stated input through the real pipeline, so the output shown is
 * produced by the same code path a live user hits — and can be compared
 * directly against what the brief said it expected.
 *
 * Building these also *found bugs*: example 1 scored a perfect-fit student at
 * 12%, example 2 reported "no existing skills" for someone with HTML/CSS/JS
 * and returned a 34-week plan for a 12-week request. All three are fixed, and
 * these presets are how we keep them fixed.
 */

export interface Scenario {
  id: string;
  label: string;
  brief: string;
  /** Verbatim from the problem statement. */
  input: Record<string, string>;
  expected: string[];
  resumeText: string;
  profile: {
    interests: string[];
    hoursPerWeek: number;
    horizonWeeks: number;
    targetRoleId: string | null;
    education: { degree: string; branch: string; gradYear: number };
    name: string;
  };
  /** Which page best demonstrates the answer. */
  showOn: "/careers" | "/roadmap" | "/dashboard";
}

export const SCENARIOS: Scenario[] = [
  {
    id: "ps-1",
    label: "Example 1 — Career path recommendation",
    brief: "A 2nd-year student with almost nothing on their resume and no idea what they want.",
    input: {
      Education: "B.Tech Computer Science, 2nd Year",
      Interests: "Artificial Intelligence, Problem Solving",
      Skills: "Python, Basic Mathematics",
      "Career Goal": "Not sure",
    },
    expected: [
      "Recommended paths: AI/ML Engineer, Data Scientist",
      "Suggested next step: explore both through introductory modules",
      "Recommended skills: Python, Statistics, Linear Algebra, ML Fundamentals",
      "Suggested action: complete a beginner-level AI project",
    ],
    resumeText: `B.Tech Computer Science, 2nd Year student.
Skills: Python, Basic Mathematics.
Interested in Artificial Intelligence and Problem Solving.
Completed introductory Python coursework and basic mathematics including probability, statistics and linear algebra.`,
    profile: {
      name: "Example 1",
      // Faithful to the brief: "Artificial Intelligence, Problem Solving".
      // Nothing more is inferred — adding "building" was enough to float Game
      // Developer above Data Scientist, which is exactly the kind of quiet
      // input-stuffing that makes a demo look better than the product is.
      interests: ["ai", "logic"],
      hoursPerWeek: 10,
      horizonWeeks: 12,
      targetRoleId: null,
      education: { degree: "B.Tech", branch: "Computer Science", gradYear: 2029 },
    },
    showOn: "/careers",
  },
  {
    id: "ps-2",
    label: "Example 2 — Skill gap analysis",
    brief: "A beginner who knows the frontend basics and wants to go full-stack.",
    input: {
      "Target Role": "Full Stack Developer",
      "Current Skills": "HTML, CSS, JavaScript",
      Experience: "Beginner",
    },
    expected: [
      "Existing skills: Frontend Fundamentals",
      "Skills to develop: React, Backend Development, APIs, Databases, Git",
      "Identified gap: backend development and database knowledge",
      "Next step: a structured roadmap across frontend, backend and databases",
    ],
    resumeText: `Beginner web development student.
Skills: HTML, CSS, JavaScript.
Built a few static web pages as part of coursework.
No professional experience yet.`,
    profile: {
      name: "Example 2",
      interests: ["building", "web"],
      hoursPerWeek: 10,
      horizonWeeks: 12,
      targetRoleId: "fullstack-engineer",
      education: { degree: "B.Tech", branch: "Computer Science", gradYear: 2028 },
    },
    showOn: "/careers",
  },
  {
    id: "ps-3",
    label: "Example 3 — Personalised learning roadmap",
    brief: "Python and maths, aiming at AI/ML, with a hard 12-week deadline at 10 hours a week.",
    input: {
      "Target Role": "AI/ML Engineer",
      "Current Skills": "Python, Basic Mathematics",
      "Available Learning Time": "10 hours per week",
      "Target Timeline": "12 weeks",
    },
    expected: [
      "Weeks 1–3: Python and Mathematics",
      "Weeks 4–6: Data Analysis",
      "Weeks 7–9: Machine Learning",
      "Weeks 10–12: Build an end-to-end ML project",
    ],
    resumeText: `Student with Python and basic mathematics.
Comfortable writing Python scripts and functions.
Studied probability, statistics and linear algebra in coursework.
No machine learning experience yet.`,
    profile: {
      name: "Example 3",
      interests: ["ai", "research", "logic"],
      hoursPerWeek: 10,
      horizonWeeks: 12,
      targetRoleId: "ml-engineer",
      education: { degree: "B.Tech", branch: "Computer Science", gradYear: 2028 },
    },
    showOn: "/roadmap",
  },
];

export const SCENARIO_BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));
