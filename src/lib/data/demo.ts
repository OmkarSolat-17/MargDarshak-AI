/**
 * Demo seed.
 *
 * Used by the "Load demo student" button so a judge (or a screen recording)
 * can see the full product in ten seconds without typing a resume.
 *
 * Important: the demo does not inject fake scores. It feeds this resume text
 * through the *real* extraction pipeline and simulates the adaptive assessment
 * against the *real* IRT model using the latent abilities below. Everything
 * the demo shows is therefore produced by the same code path a real user hits.
 */

export const DEMO_RESUME = `Ananya Krishnan
Bengaluru, Karnataka | ananya.krishnan.dev@gmail.com | github.com/ananyak-dev | +91 98XXX XXXXX

EDUCATION
B.Tech in Computer Science and Engineering, RV Institute of Technology, Bengaluru
Expected graduation 2027 | CGPA: 8.4/10

EXPERIENCE
Web Development Intern — Thinkbridge Technologies (Jun 2026 – Aug 2026)
- Built 6 responsive React components for the internal admin portal, used daily by ~40 operations staff.
- Wrote REST endpoints in Node.js and Express for the ticket-assignment module; added input validation and basic error handling.
- Collaborated with two senior engineers using Git feature branches and pull-request reviews.
- Reduced a slow listing page from 4.2s to 1.6s by paginating the query and adding a loading skeleton.

PROJECTS
CampusConnect — Student event discovery platform (React, Node.js, MongoDB)
- Developed a full-stack web app where students across 3 colleges post and RSVP to events.
- Implemented JWT-based login and role-based access for organisers vs attendees.
- Deployed on Render with a MongoDB Atlas cluster; roughly 300 registered users during the fest week.

Placement Predictor — Machine learning mini-project (Python, pandas, scikit-learn)
- Cleaned a 4,200-row placement dataset and engineered features from CGPA, backlogs and internship history.
- Trained logistic regression and random forest models; compared them using accuracy and ROC-AUC.
- Presented findings to the department with matplotlib visualisations.

Expense Tracker CLI (Python)
- Academic project using SQLite for storage and argparse for the command line interface.

TECHNICAL SKILLS
Languages: Python, JavaScript, Java, C, SQL
Web: React, HTML, CSS, Node.js, Express, Bootstrap
Data: pandas, NumPy, matplotlib, scikit-learn (basic)
Tools: Git, GitHub, VS Code, Postman, MongoDB, MySQL
Familiar with: Docker basics, Linux command line

ACHIEVEMENTS & ACTIVITIES
- Finalist, Smart India Hackathon internal round 2026.
- Core member, college coding club; conducted two introductory Python sessions for juniors.
- Solved 180+ problems on LeetCode (mostly easy and medium).
`;

export const DEMO_PROFILE = {
  name: "Ananya Krishnan",
  email: "ananya.krishnan.dev@gmail.com",
  education: {
    degree: "B.Tech",
    branch: "Computer Science",
    gradYear: 2027,
    institute: "RV Institute of Technology, Bengaluru",
    cgpa: "8.4",
  },
  hoursPerWeek: 12,
  horizonWeeks: 20,
  interests: ["building", "ai", "web", "data", "logic"],
};

/**
 * Latent ability (θ, logit scale) used to simulate the adaptive assessment.
 * This is the "ground truth" student — the engine has to discover it from
 * responses, exactly as it would with a real person.
 */
export const DEMO_LATENT_THETA: Record<string, number> = {
  javascript: 0.55,
  react: 0.35,
  python: 0.75,
  sql: -0.15,
  "programming-fundamentals": 1.0,
  dsa: 0.1,
  git: 0.6,
  "rest-api": 0.2,
  nodejs: 0.3,
  "machine-learning": -0.35,
  "html-css": 0.7,
  "database-design": -0.5,
  docker: -0.9,
  "system-design": -1.1,
  communication: 0.45,
  "model-evaluation": -0.6,
  pandas: 0.25,
  testing: -0.75,
  "llm-engineering": -1.3,
  "data-analysis": 0.05,
};

export const DEMO_JD = `Associate AI Engineer — Fresher / 0-1 years
Bengaluru (Hybrid) · Full-time

About the role
We are building retrieval-augmented products on top of large language models for enterprise customers in BFSI. You will work directly with the founding engineering team on features that ship to production every week.

What you will do
- Build and maintain RAG pipelines over customer document corpora
- Design prompts and evaluation sets; measure quality regressions before release
- Write clean Python services (FastAPI) with proper typing and tests
- Work with vector databases and embedding models to improve retrieval quality
- Partner with the product team to turn vague requirements into shippable scope

Must have
- Strong Python fundamentals and comfort with Git-based workflows
- Solid understanding of REST API design
- Hands-on experience building at least one LLM-powered application (personal projects count)
- Familiarity with prompt engineering and why models hallucinate
- Good written communication — we are a documentation-first team

Nice to have
- Experience with vector databases (Pinecone, Chroma, pgvector)
- Exposure to Docker and basic cloud deployment on AWS
- Any experience with model evaluation or building eval harnesses
- Contributions to open source

What we offer
₹8–14 LPA depending on demonstrated ability, plus ESOPs. Laptop of your choice, learning budget, and a team that reviews every PR.`;
