/**
 * Career role taxonomy.
 *
 * Each role is a weighted requirement vector over the skill graph plus the
 * market context a student actually needs to make a decision (pay band,
 * demand, remote-friendliness, how hard it is to break in).
 *
 * Salary bands are indicative India ranges in LPA (lakhs per annum), compiled
 * as a seeded reference dataset for 2025-26 — they are directional, not a
 * live feed, and the UI labels them as such.
 */

export interface RoleSkillReq {
  skillId: string;
  /** 1 = nice to have, 5 = you will be rejected without it. */
  weight: number;
  /** Proficiency (0-100) a hiring bar expects at entry level. */
  target: number;
}

export interface WorkStyle {
  building: number;
  analysing: number;
  people: number;
  creative: number;
  systems: number;
}

export interface Role {
  id: string;
  title: string;
  family: string;
  summary: string;
  dayInLife: string[];
  skills: RoleSkillReq[];
  /** INR lakhs per annum. */
  salary: { entry: [number, number]; mid: [number, number]; senior: [number, number] };
  /** 0-100 relative hiring volume in India. */
  demandIndex: number;
  /** Indicative YoY growth in openings, %. */
  growth: number;
  remoteFriendly: number;
  entryBarrier: "low" | "medium" | "high";
  interestTags: string[];
  workStyle: WorkStyle;
  altTitles: string[];
  hiresFrom: string[];
}

export const SALARY_NOTE =
  "Indicative India ranges (LPA) from a seeded 2025-26 reference dataset. Directional guidance, not a live market feed.";

type R = [
  id: string,
  title: string,
  family: string,
  summary: string,
  dayInLife: string,
  skills: string, // "skillId:weight:target|..."
  salary: string, // "e1-e2,m1-m2,s1-s2"
  demandIndex: number,
  growth: number,
  remote: number,
  barrier: "low" | "medium" | "high",
  interests: string,
  workStyle: string, // "building,analysing,people,creative,systems"
  altTitles: string,
  hiresFrom: string,
];

const ROWS: R[] = [
  [
    "frontend-engineer",
    "Frontend Engineer",
    "Software Engineering",
    "You own what the user actually touches — turning design files into fast, accessible, resilient interfaces.",
    "Build a component against a Figma spec|Debug a layout bug across three browsers|Cut 400ms off a page load|Review a teammate's PR|Pair with design on an empty state",
    "javascript:5:75|html-css:5:80|react:5:75|typescript:4:65|responsive-design:4:70|git:4:70|browser-apis:3:60|state-management:3:60|rest-api:3:55|web-performance:3:55|accessibility:2:50|testing:3:55|tailwind:2:55|nextjs:3:55|ui-animation:1:40|collaboration:3:65",
    "4-9,9-20,20-42",
    88, 11, 72, "low",
    "building,visual,web,creative",
    "0.9,0.45,0.5,0.8,0.4",
    "UI Engineer,React Developer,Web Developer",
    "Product startups, agencies, SaaS, e-commerce",
  ],
  [
    "backend-engineer",
    "Backend Engineer",
    "Software Engineering",
    "You build the systems behind the screen — APIs, data models and the reliability guarantees everything else depends on.",
    "Design an endpoint contract with the mobile team|Add an index that drops a query from 2s to 30ms|Write migration + rollback plan|Triage a 5xx spike|Document an auth flow",
    "api-design:5:75|rest-api:5:75|sql:5:75|relational-db:4:70|database-design:4:70|git:4:70|dsa:4:65|testing:4:65|authentication:4:65|caching:3:60|docker:3:60|system-design:4:60|linux-cli:3:55|backend-security:3:60|message-queues:2:45|python:3:65|nodejs:3:60",
    "4-9,9-22,22-48",
    90, 12, 70, "medium",
    "building,systems,logic",
    "0.9,0.6,0.35,0.35,0.9",
    "Software Engineer (Backend),API Developer,Server-side Engineer",
    "Product companies, fintech, SaaS, services firms",
  ],
  [
    "fullstack-engineer",
    "Full-Stack Engineer",
    "Software Engineering",
    "You ship a feature end to end. The highest-leverage profile for startups and the fastest route from student project to production.",
    "Build a feature from schema to UI|Set up a deploy pipeline|Fix a CORS bug and a flex bug in one hour|Scope a ticket with the founder|Write the migration and the component",
    "javascript:5:75|react:5:70|nodejs:4:65|rest-api:5:70|sql:4:70|html-css:4:70|git:5:75|typescript:3:60|database-design:3:60|docker:3:55|testing:3:55|authentication:3:60|nextjs:3:55|system-design:3:50|ci-cd:2:50|ownership:4:70",
    "4-10,10-24,24-50",
    85, 13, 75, "medium",
    "building,web,startup",
    "0.95,0.55,0.45,0.6,0.6",
    "Full Stack Developer,Product Engineer,MERN Developer",
    "Early-stage startups, SaaS, consultancies",
  ],
  [
    "ai-engineer",
    "AI / LLM Application Engineer",
    "Artificial Intelligence",
    "You build products on top of foundation models — retrieval, agents, evals and the unglamorous reliability work that makes them usable.",
    "Design a RAG pipeline over internal docs|Write an eval set before shipping a prompt change|Cut token cost 40% with caching|Add tool-calling guardrails|Ship a latency fix",
    "python:5:75|llm-engineering:5:75|prompt-engineering:4:75|rag:4:70|vector-db:4:65|api-design:4:65|generative-ai:4:70|ai-agents:3:60|model-evaluation:3:60|git:4:70|docker:3:55|fastapi:3:60|nlp:2:50|ai-ethics:2:50|system-design:3:55|technical-writing:3:60",
    "6-14,14-30,30-65",
    94, 46, 78, "medium",
    "ai,building,research",
    "0.85,0.75,0.35,0.65,0.7",
    "GenAI Engineer,LLM Engineer,Applied AI Engineer",
    "AI startups, product companies, enterprise AI teams",
  ],
  [
    "ml-engineer",
    "Machine Learning Engineer",
    "Artificial Intelligence",
    "You take models from notebook to production and keep them honest once real traffic hits them.",
    "Build a training pipeline|Debug train/serve skew|Set up drift monitoring|Run an offline eval against a baseline|Package a model behind an API",
    "python:5:80|machine-learning:5:80|math-stats:4:70|pandas:4:75|scikit-learn:4:70|model-evaluation:5:75|feature-engineering:4:70|deep-learning:3:60|mlops:4:65|sql:3:65|docker:3:60|git:4:70|pytorch:3:60|ci-cd:2:50|system-design:3:55|data-analysis:3:65",
    "6-13,13-28,28-60",
    89, 28, 68, "high",
    "ai,logic,research,building",
    "0.8,0.9,0.3,0.45,0.75",
    "ML Engineer,Applied Scientist,AI/ML Developer",
    "Product companies, AI labs, fintech, healthtech",
  ],
  [
    "data-scientist",
    "Data Scientist",
    "Data",
    "You answer business questions with evidence — modelling, experiments, and the judgement to know when the number is lying.",
    "Frame a churn question as a model|Clean a genuinely awful dataset|Run and read an A/B test|Present findings to a non-technical VP|Kill your own hypothesis",
    "python:5:75|math-stats:5:80|pandas:5:75|machine-learning:4:70|data-analysis:5:80|sql:5:75|data-visualization:4:70|model-evaluation:4:70|ab-testing:4:65|communication:4:75|feature-engineering:3:60|business-acumen:3:60|scikit-learn:3:65|presentation:3:65",
    "6-12,12-26,26-55",
    84, 19, 65, "high",
    "data,logic,research,business",
    "0.55,0.95,0.5,0.4,0.5",
    "Decision Scientist,Applied Data Scientist",
    "Consumer tech, banks, consulting, healthtech",
  ],
  [
    "data-analyst",
    "Data Analyst",
    "Data",
    "The most accessible high-value entry point into tech. You turn raw tables into the dashboard a business runs its week on.",
    "Write the SQL nobody else wants to write|Rebuild a broken dashboard|Find why signups dipped on Tuesday|Automate a weekly report|Explain a metric definition for the tenth time",
    "sql:5:80|excel:4:75|data-analysis:5:75|data-visualization:4:75|business-intelligence:4:70|communication:4:75|power-bi:3:65|math-stats:3:60|python:3:55|pandas:3:55|business-acumen:3:60|relational-db:3:60|metrics-analytics:3:60|presentation:3:65|critical-thinking:3:65",
    "3-7,7-15,15-30",
    92, 15, 70, "low",
    "data,business,logic",
    "0.35,0.95,0.6,0.3,0.35",
    "Business Analyst (Data),Insights Analyst,Reporting Analyst",
    "Every industry — banks, retail, SaaS, consulting, healthcare",
  ],
  [
    "data-engineer",
    "Data Engineer",
    "Data",
    "You build the pipelines everyone else's dashboards and models silently depend on.",
    "Backfill six months of a broken pipeline|Model a new source into the warehouse|Add data-quality tests|Cut warehouse spend|Debug a 3am Airflow failure",
    "sql:5:80|python:5:75|etl:5:75|data-warehousing:4:70|database-design:4:70|airflow:4:65|data-modeling-dim:4:65|docker:3:60|linux-cli:3:60|git:4:70|spark:3:55|cloud-architecture:3:55|aws:3:60|query-optimization:3:65|monitoring:2:50",
    "5-11,11-24,24-50",
    86, 22, 72, "medium",
    "data,systems,building",
    "0.75,0.7,0.3,0.25,0.9",
    "Analytics Engineer,ETL Developer,Big Data Engineer",
    "SaaS, fintech, e-commerce, consulting",
  ],
  [
    "bi-analyst",
    "BI Developer",
    "Data",
    "You own the semantic layer — the definitions, dashboards and self-serve tooling a company trusts.",
    "Build a Power BI model with proper DAX|Reconcile two conflicting revenue numbers|Train a business team on self-serve|Design a KPI tree|Optimise a slow report",
    "sql:5:80|power-bi:5:75|data-visualization:5:75|business-intelligence:5:75|data-modeling-dim:4:70|excel:4:70|data-warehousing:3:60|communication:4:70|business-acumen:4:65|tableau:2:55|stakeholder-management:3:60|query-optimization:3:60",
    "4-8,8-17,17-34",
    76, 12, 66, "low",
    "data,business,visual",
    "0.5,0.85,0.6,0.5,0.4",
    "Power BI Developer,Reporting Engineer,Analytics Specialist",
    "Enterprises, consulting, manufacturing, BFSI",
  ],
  [
    "devops-engineer",
    "DevOps Engineer",
    "Infrastructure",
    "You make shipping boring — pipelines, infrastructure as code, and an environment nobody has to fight.",
    "Cut CI time from 18 to 6 minutes|Write the Terraform module|Roll back a bad deploy safely|Patch a container base image|Automate an on-call runbook",
    "linux-cli:5:75|docker:5:75|ci-cd:5:75|git:5:75|bash-scripting:4:70|aws:4:70|kubernetes:4:65|terraform:4:65|networking:4:65|monitoring:4:65|security-fundamentals:3:55|python:3:60|system-design:3:55|sre:3:55",
    "5-11,11-25,25-52",
    83, 17, 74, "medium",
    "systems,building,automation",
    "0.75,0.6,0.4,0.25,0.95",
    "Platform Engineer,Build & Release Engineer,Cloud DevOps",
    "SaaS, fintech, services firms, cloud consultancies",
  ],
  [
    "cloud-engineer",
    "Cloud Engineer",
    "Infrastructure",
    "You design and run what the business sits on top of — networks, identity, cost and resilience in a cloud account.",
    "Design a multi-AZ architecture|Cut a 30% cloud bill|Lock down IAM|Migrate a workload off a VM|Write an architecture decision record",
    "aws:5:75|networking:5:70|linux-cli:4:70|terraform:4:65|docker:4:65|cloud-architecture:4:65|security-fundamentals:4:60|monitoring:3:60|ci-cd:3:60|bash-scripting:3:60|serverless:3:55|system-design:3:55|kubernetes:3:55",
    "5-10,10-23,23-48",
    80, 16, 70, "medium",
    "systems,business,automation",
    "0.7,0.65,0.45,0.25,0.95",
    "Cloud Infrastructure Engineer,AWS Engineer,Solutions Engineer",
    "Cloud consultancies, enterprises, SaaS",
  ],
  [
    "sre-engineer",
    "Site Reliability Engineer",
    "Infrastructure",
    "You are the person who decides what 'reliable enough' means, and then engineers it.",
    "Define an SLO with a product team|Lead an incident bridge|Write a blameless postmortem|Build a load test|Automate away toil",
    "linux-cli:5:75|monitoring:5:75|networking:4:70|sre:5:70|kubernetes:4:65|docker:4:70|system-design:4:65|bash-scripting:4:65|ci-cd:3:60|terraform:3:60|python:3:60|debugging:4:70|incident-response:3:55",
    "6-12,12-28,28-58",
    70, 14, 72, "high",
    "systems,logic,automation",
    "0.65,0.8,0.45,0.2,1.0",
    "Reliability Engineer,Production Engineer,Infrastructure SRE",
    "Large-scale consumer tech, fintech, cloud providers",
  ],
  [
    "mlops-engineer",
    "MLOps Engineer",
    "Artificial Intelligence",
    "The bridge role: you give data scientists a production path and keep deployed models observable.",
    "Build a model registry workflow|Containerise a training job|Add drift alerts|Set up GPU scheduling|Automate retraining",
    "python:5:75|mlops:5:75|docker:5:75|ci-cd:4:70|machine-learning:4:65|kubernetes:4:60|aws:4:60|monitoring:4:65|git:4:70|linux-cli:4:65|terraform:3:55|model-evaluation:3:60|system-design:3:55",
    "6-13,13-28,28-58",
    72, 31, 72, "high",
    "ai,systems,automation",
    "0.75,0.7,0.3,0.25,0.95",
    "ML Platform Engineer,AI Infrastructure Engineer",
    "AI-first companies, enterprise ML teams",
  ],
  [
    "cv-engineer",
    "Computer Vision Engineer",
    "Artificial Intelligence",
    "You make machines read the physical world — inspection lines, medical scans, cameras, robots.",
    "Label and audit a dataset|Tune a detection model for edge latency|Handle a lighting-shift failure mode|Deploy to a Jetson device|Measure real-world precision",
    "python:5:80|computer-vision:5:80|deep-learning:5:75|pytorch:4:70|math-stats:4:65|model-evaluation:4:70|machine-learning:4:70|feature-engineering:3:55|docker:3:55|mlops:3:55|git:4:65|linux-cli:3:55",
    "6-12,12-26,26-55",
    62, 18, 55, "high",
    "ai,research,visual",
    "0.75,0.9,0.25,0.5,0.7",
    "Vision Engineer,Perception Engineer,Imaging Scientist",
    "Manufacturing AI, healthtech, robotics, defence tech",
  ],
  [
    "security-analyst",
    "Cybersecurity Analyst",
    "Security",
    "You sit in the SOC — detecting, triaging and containing what gets past the perimeter.",
    "Triage 40 alerts and find the one that matters|Tune a noisy detection rule|Investigate a phishing report|Write an incident timeline|Brief leadership on risk",
    "security-fundamentals:5:80|networking:5:70|incident-response:4:70|siem:4:70|linux-cli:4:65|network-security:4:65|app-security:3:55|cryptography:3:55|grc:3:55|technical-writing:3:60|critical-thinking:4:70|python:2:50",
    "4-9,9-20,20-42",
    78, 20, 58, "medium",
    "security,logic,systems",
    "0.45,0.9,0.5,0.25,0.8",
    "SOC Analyst,Information Security Analyst,Threat Analyst",
    "BFSI, IT services, MSSPs, large enterprises",
  ],
  [
    "pentester",
    "Penetration Tester",
    "Security",
    "Authorised offence. You break systems on purpose and write the report that gets them fixed.",
    "Scope an engagement|Chain a low and a medium into a critical|Write a reproducible PoC|Re-test a fix|Present findings without blaming anyone",
    "pentesting:5:80|app-security:5:75|security-fundamentals:5:80|networking:4:70|linux-cli:5:70|backend-security:4:65|python:4:65|cryptography:3:55|technical-writing:4:70|bash-scripting:3:60|incident-response:2:45",
    "4-10,10-22,22-48",
    64, 17, 60, "high",
    "security,logic,building",
    "0.6,0.9,0.4,0.6,0.7",
    "VAPT Engineer,Offensive Security Engineer,Red Teamer",
    "Security firms, BFSI, consulting, product security teams",
  ],
  [
    "android-developer",
    "Android Developer",
    "Mobile",
    "You ship to a billion devices with wildly different hardware, networks and patience levels.",
    "Rebuild a screen in Compose|Fix an ANR on a 2GB device|Handle an offline sync edge case|Shrink the APK|Ship a staged rollout",
    "kotlin:5:75|android-dev:5:75|oop:4:70|git:4:70|rest-api:4:65|mobile-ux:3:60|testing:3:55|database-design:3:55|debugging:4:65|ci-cd:2:50|java:3:60|ui-design:2:45",
    "4-9,9-20,20-42",
    71, 9, 62, "medium",
    "mobile,building,visual",
    "0.9,0.5,0.4,0.6,0.5",
    "Mobile Engineer (Android),Kotlin Developer",
    "Consumer apps, fintech, e-commerce, services firms",
  ],
  [
    "crossplatform-mobile",
    "Cross-Platform Mobile Developer",
    "Mobile",
    "One codebase, both stores. The pragmatic choice for startups that need to be everywhere at once.",
    "Build a shared component for iOS and Android|Bridge a native module|Debug a platform-only crash|Set up OTA updates|Tune list performance",
    "react-native:5:75|javascript:5:75|react:4:70|mobile-ux:4:65|rest-api:4:65|git:4:70|typescript:3:60|state-management:3:60|testing:3:50|flutter:2:45|debugging:3:60|ci-cd:2:50",
    "4-9,9-19,19-40",
    68, 11, 74, "medium",
    "mobile,building,startup",
    "0.9,0.5,0.4,0.65,0.5",
    "React Native Developer,Flutter Developer,Mobile App Developer",
    "Startups, agencies, D2C brands",
  ],
  [
    "product-manager",
    "Associate Product Manager",
    "Product",
    "You own the problem, not the solution. Judgement, written clarity and saying no are the job.",
    "Write a one-page problem brief|Cut scope to hit a date|Watch five user interviews|Argue a metric definition|Unblock engineering with a decision",
    "product-thinking:5:80|communication:5:80|requirements:4:75|roadmapping:4:70|metrics-analytics:4:70|stakeholder-management:4:70|data-analysis:3:60|agile-scrum:3:65|market-research:3:60|business-acumen:4:65|sql:3:55|presentation:4:70|ux-research:3:55|critical-thinking:4:75",
    "6-14,14-32,32-70",
    67, 10, 62, "high",
    "business,people,building,creative",
    "0.55,0.75,0.95,0.7,0.4",
    "APM,Product Analyst,Technical Product Manager",
    "Product companies, startups, consumer tech",
  ],
  [
    "product-designer",
    "Product Designer (UI/UX)",
    "Design",
    "You decide what the product feels like to use — flows, states, hierarchy, and the empty screens nobody budgets for.",
    "Map a flow before opening Figma|Design the error state|Run a 5-user test|Extend the design system|Hand off with real specs",
    "ui-design:5:80|figma:5:80|ux-research:4:70|prototyping:4:70|interaction-design:4:70|design-systems:4:65|usability-testing:3:60|information-architecture:3:60|communication:4:70|html-css:2:45|accessibility:3:55|product-thinking:3:60|presentation:3:65",
    "4-9,9-20,20-45",
    69, 12, 72, "medium",
    "visual,creative,people,building",
    "0.6,0.5,0.7,1.0,0.3",
    "UI/UX Designer,Experience Designer,Interaction Designer",
    "Product companies, design studios, startups",
  ],
  [
    "ux-researcher",
    "UX Researcher",
    "Design",
    "You bring evidence into rooms full of opinions.",
    "Write a discussion guide|Run and synthesise 8 interviews|Build a research repository|Challenge a roadmap with data|Present a journey map",
    "ux-research:5:80|usability-testing:5:75|communication:5:75|information-architecture:3:60|math-stats:3:55|presentation:4:70|critical-thinking:4:75|product-thinking:3:60|data-analysis:3:55|technical-writing:3:60|figma:2:45",
    "4-9,9-19,19-40",
    48, 9, 70, "high",
    "people,research,creative",
    "0.3,0.85,0.95,0.6,0.25",
    "Design Researcher,User Researcher,Insights Lead",
    "Large product orgs, consultancies, fintech",
  ],
  [
    "business-analyst",
    "Business Analyst",
    "Business",
    "You translate between the business and the build — requirements, process, and the gap nobody documented.",
    "Map an as-is process|Write a BRD|Reconcile two teams' definitions|Build a cost model in Excel|Run a UAT cycle",
    "requirements:5:80|communication:5:80|excel:4:75|sql:4:65|business-acumen:4:70|stakeholder-management:4:70|data-analysis:4:65|agile-scrum:3:60|presentation:4:70|market-research:3:55|data-visualization:3:60|critical-thinking:4:70|technical-writing:3:65",
    "4-8,8-18,18-36",
    74, 8, 60, "low",
    "business,people,data",
    "0.35,0.85,0.9,0.4,0.4",
    "Functional Consultant,Process Analyst,Product Analyst",
    "Consulting, BFSI, IT services, ERP implementations",
  ],
  [
    "qa-sdet",
    "QA Automation Engineer (SDET)",
    "Software Engineering",
    "You are the last line before the user. Increasingly a coding role, not a clicking one.",
    "Write a Playwright suite|Flake-hunt a CI test|Build test data factories|Automate an API regression pack|Own the release checklist",
    "testing:5:80|programming-fundamentals:4:70|python:4:65|git:4:70|rest-api:4:65|debugging:4:70|ci-cd:4:65|sql:3:60|javascript:3:60|docker:3:55|technical-writing:3:60|critical-thinking:4:70",
    "3-7,7-16,16-34",
    73, 7, 68, "low",
    "logic,building,systems",
    "0.7,0.85,0.4,0.25,0.65",
    "Test Automation Engineer,SDET,Quality Engineer",
    "IT services, product companies, fintech",
  ],
  [
    "game-developer",
    "Game Developer",
    "Software Engineering",
    "Tight loops, hard constraints and the only discipline where 'feel' is a measurable spec.",
    "Tune a jump arc for 40 minutes|Profile a frame budget|Build a save system|Fix physics tunnelling|Playtest and cut a mechanic",
    "cpp:4:65|csharp:4:70|programming-fundamentals:5:80|oop:4:70|math-stats:4:65|debugging:4:70|problem-solving:5:75|git:4:65|ui-design:2:45|dsa:4:65|testing:2:45",
    "3-8,8-18,18-40",
    42, 9, 50, "high",
    "building,creative,logic",
    "0.95,0.65,0.3,0.9,0.6",
    "Unity Developer,Gameplay Programmer,Technical Artist",
    "Game studios, AR/VR, edtech simulation, ad-tech",
  ],
];

function parseSkills(s: string): RoleSkillReq[] {
  return s.split("|").map((part) => {
    const [skillId, weight, target] = part.split(":");
    return { skillId, weight: Number(weight), target: Number(target) };
  });
}

function parseSalary(s: string): Role["salary"] {
  const [e, m, sr] = s.split(",");
  const band = (x: string) => x.split("-").map(Number) as [number, number];
  return { entry: band(e), mid: band(m), senior: band(sr) };
}

export const ROLES: Role[] = ROWS.map((r) => ({
  id: r[0],
  title: r[1],
  family: r[2],
  summary: r[3],
  dayInLife: r[4].split("|"),
  skills: parseSkills(r[5]),
  salary: parseSalary(r[6]),
  demandIndex: r[7],
  growth: r[8],
  remoteFriendly: r[9],
  entryBarrier: r[10],
  interestTags: r[11].split(",").map((t) => t.trim()),
  workStyle: (() => {
    const [building, analysing, people, creative, systems] = r[12].split(",").map(Number);
    return { building, analysing, people, creative, systems };
  })(),
  altTitles: r[13].split(","),
  hiresFrom: r[14].split(",").map((x) => x.trim()),
}));

export const ROLE_BY_ID = new Map(ROLES.map((r) => [r.id, r]));

export function getRole(id: string): Role | undefined {
  return ROLE_BY_ID.get(id);
}

export const ROLE_FAMILIES = Array.from(new Set(ROLES.map((r) => r.family))).sort();

/** The interest dimensions we ask about during onboarding. */
export const INTEREST_OPTIONS: { id: string; label: string; hint: string }[] = [
  { id: "building", label: "Building things", hint: "Shipping software people use" },
  { id: "data", label: "Data & numbers", hint: "Finding the story in a dataset" },
  { id: "ai", label: "AI & machine learning", hint: "Models, agents, intelligence" },
  { id: "visual", label: "Visual & interface craft", hint: "How it looks and feels" },
  { id: "systems", label: "Systems & infrastructure", hint: "Scale, reliability, plumbing" },
  { id: "security", label: "Security & hacking", hint: "Breaking and defending" },
  { id: "business", label: "Business & strategy", hint: "Markets, money, decisions" },
  { id: "people", label: "People & communication", hint: "Research, alignment, leading" },
  { id: "research", label: "Research & depth", hint: "Going deep on hard problems" },
  { id: "creative", label: "Creative work", hint: "Open-ended, expressive problems" },
  { id: "mobile", label: "Mobile apps", hint: "Phones, stores, on-the-go UX" },
  { id: "web", label: "The web", hint: "Browsers, sites, web platform" },
  { id: "logic", label: "Logic & puzzles", hint: "Algorithms and reasoning" },
  { id: "startup", label: "Startup pace", hint: "Wide scope, fast shipping" },
  { id: "automation", label: "Automation", hint: "Removing manual work forever" },
];
