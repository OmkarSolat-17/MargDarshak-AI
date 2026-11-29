/**
 * Curated learning resource catalogue.
 *
 * A static, hand-picked set — deliberately not a scraped link dump. The planner
 * attaches resources to each roadmap milestone, preferring free material and
 * matching the depth of the milestone.
 */

export interface Resource {
  id: string;
  title: string;
  provider: string;
  url: string;
  type: "course" | "docs" | "practice" | "book" | "video" | "article";
  skills: string[];
  hours: number;
  free: boolean;
  /** 1-5 — editorial quality/relevance weight. */
  rating: number;
}

type RR = [string, string, string, Resource["type"], string, number, boolean, number];

const ROWS: RR[] = [
  // foundations & languages
  ["CS50x: Introduction to Computer Science", "Harvard / edX", "https://cs50.harvard.edu/x/", "course", "programming-fundamentals,c-lang,problem-solving,dsa", 100, true, 5],
  ["The Odin Project — Foundations", "The Odin Project", "https://www.theodinproject.com/", "course", "html-css,javascript,git,programming-fundamentals", 120, true, 5],
  ["freeCodeCamp Responsive Web Design", "freeCodeCamp", "https://www.freecodecamp.org/learn/", "practice", "html-css,responsive-design,accessibility", 60, true, 4],
  ["Python Official Tutorial", "python.org", "https://docs.python.org/3/tutorial/", "docs", "python,programming-fundamentals", 20, true, 4],
  ["Automate the Boring Stuff with Python", "Al Sweigart", "https://automatetheboringstuff.com/", "book", "python,bash-scripting,problem-solving", 35, true, 4],
  ["JavaScript.info — The Modern JavaScript Tutorial", "javascript.info", "https://javascript.info/", "docs", "javascript,browser-apis,typescript", 55, true, 5],
  ["MDN Web Docs", "Mozilla", "https://developer.mozilla.org/", "docs", "html-css,javascript,browser-apis,accessibility,web-performance", 30, true, 5],
  ["TypeScript Handbook", "Microsoft", "https://www.typescriptlang.org/docs/handbook/intro.html", "docs", "typescript", 18, true, 5],
  ["Exercism — Language Tracks", "Exercism", "https://exercism.org/", "practice", "python,javascript,java,go,rust,cpp,kotlin,programming-fundamentals", 40, true, 4],
  ["Learn Git Branching", "learngitbranching.js.org", "https://learngitbranching.js.org/", "practice", "git", 8, true, 5],
  ["Pro Git (2nd Edition)", "Scott Chacon", "https://git-scm.com/book/en/v2", "book", "git", 14, true, 4],
  ["The Missing Semester of Your CS Education", "MIT", "https://missing.csail.mit.edu/", "course", "linux-cli,bash-scripting,git,debugging", 16, true, 5],

  // DSA & interview
  ["NeetCode 150", "NeetCode", "https://neetcode.io/practice", "practice", "dsa,problem-solving", 80, true, 5],
  ["LeetCode", "LeetCode", "https://leetcode.com/", "practice", "dsa,problem-solving,sql", 100, true, 4],
  ["Striver's A2Z DSA Course Sheet", "takeUforward", "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/", "practice", "dsa,problem-solving,cpp,java", 120, true, 5],
  ["Grokking Algorithms", "Aditya Bhargava", "https://www.manning.com/books/grokking-algorithms-second-edition", "book", "dsa,problem-solving", 20, false, 4],
  ["System Design Primer", "Donne Martin", "https://github.com/donnemartin/system-design-primer", "docs", "system-design,caching,database-design,message-queues,api-design", 40, true, 5],
  ["Designing Data-Intensive Applications", "Martin Kleppmann", "https://dataintensive.net/", "book", "system-design,database-design,message-queues,relational-db,nosql", 45, false, 5],

  // frontend
  ["React Official Docs (react.dev)", "Meta", "https://react.dev/learn", "docs", "react,state-management,javascript", 30, true, 5],
  ["Next.js Learn", "Vercel", "https://nextjs.org/learn", "course", "nextjs,react,typescript", 20, true, 5],
  ["Full Stack Open", "University of Helsinki", "https://fullstackopen.com/en/", "course", "react,nodejs,express,typescript,testing,graphql,rest-api", 150, true, 5],
  ["CSS for JavaScript Developers (free modules)", "Josh W. Comeau", "https://www.joshwcomeau.com/", "article", "html-css,responsive-design,ui-animation", 20, true, 4],
  ["web.dev — Learn Performance", "Google", "https://web.dev/learn/performance", "course", "web-performance,browser-apis,html-css", 14, true, 5],
  ["WebAIM & WCAG Quick Reference", "WebAIM / W3C", "https://www.w3.org/WAI/WCAG22/quickref/", "docs", "accessibility", 10, true, 4],
  ["Tailwind CSS Docs", "Tailwind Labs", "https://tailwindcss.com/docs", "docs", "tailwind,html-css", 8, true, 4],
  ["Testing Library Docs", "Testing Library", "https://testing-library.com/docs/", "docs", "testing,react", 10, true, 4],

  // backend
  ["Node.js Official Guides", "OpenJS Foundation", "https://nodejs.org/en/learn", "docs", "nodejs,javascript", 16, true, 4],
  ["FastAPI Documentation", "Sebastián Ramírez", "https://fastapi.tiangolo.com/tutorial/", "docs", "fastapi,python,api-design,rest-api", 16, true, 5],
  ["Django Official Tutorial", "Django Software Foundation", "https://docs.djangoproject.com/en/stable/intro/tutorial01/", "docs", "django,python,relational-db", 18, true, 4],
  ["Spring Boot Guides", "VMware", "https://spring.io/guides", "docs", "spring-boot,java,rest-api", 24, true, 4],
  ["REST API Design Rulebook / Microsoft API Guidelines", "Microsoft", "https://github.com/microsoft/api-guidelines", "docs", "api-design,rest-api", 8, true, 4],
  ["OWASP Cheat Sheet Series", "OWASP", "https://cheatsheetseries.owasp.org/", "docs", "backend-security,app-security,authentication,security-fundamentals", 16, true, 5],
  ["The Twelve-Factor App", "Heroku", "https://12factor.net/", "article", "cloud-architecture,microservices,docker", 3, true, 4],

  // databases & data
  ["SQLBolt — Interactive SQL Lessons", "SQLBolt", "https://sqlbolt.com/", "practice", "sql", 8, true, 5],
  ["Mode SQL Tutorial", "Mode", "https://mode.com/sql-tutorial/", "course", "sql,data-analysis,query-optimization", 14, true, 5],
  ["PostgreSQL Official Documentation", "PostgreSQL Global Dev Group", "https://www.postgresql.org/docs/current/", "docs", "relational-db,sql,query-optimization,database-design", 25, true, 5],
  ["Use The Index, Luke!", "Markus Winand", "https://use-the-index-luke.com/", "book", "query-optimization,relational-db,database-design", 12, true, 5],
  ["Kaggle Learn — Pandas & Data Cleaning", "Kaggle", "https://www.kaggle.com/learn", "course", "pandas,python,data-analysis,data-visualization", 20, true, 5],
  ["Storytelling with Data", "Cole Nussbaumer Knaflic", "https://www.storytellingwithdata.com/", "book", "data-visualization,communication,presentation", 12, false, 5],
  ["Microsoft Learn — Power BI Data Analyst", "Microsoft", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi", "course", "power-bi,data-visualization,business-intelligence,data-modeling-dim", 30, true, 5],
  ["dbt Fundamentals", "dbt Labs", "https://learn.getdbt.com/", "course", "dbt,sql,data-warehousing,etl", 12, true, 4],
  ["Apache Airflow Documentation", "Apache", "https://airflow.apache.org/docs/", "docs", "airflow,etl,python", 14, true, 4],
  ["The Data Engineering Cookbook", "Andreas Kretz", "https://github.com/andkret/Cookbook", "docs", "etl,data-warehousing,spark,airflow", 20, true, 4],
  ["Trustworthy Online Controlled Experiments", "Kohavi, Tang, Xu", "https://experimentguide.com/", "book", "ab-testing,math-stats,metrics-analytics", 18, false, 5],

  // maths & ML
  ["3Blue1Brown — Essence of Linear Algebra", "3Blue1Brown", "https://www.3blue1brown.com/topics/linear-algebra", "video", "math-stats", 8, true, 5],
  ["Khan Academy — Statistics & Probability", "Khan Academy", "https://www.khanacademy.org/math/statistics-probability", "course", "math-stats", 30, true, 5],
  ["StatQuest with Josh Starmer", "StatQuest", "https://www.youtube.com/@statquest", "video", "math-stats,machine-learning,model-evaluation", 25, true, 5],
  ["Machine Learning Specialization", "Andrew Ng / DeepLearning.AI", "https://www.coursera.org/specializations/machine-learning-introduction", "course", "machine-learning,math-stats,model-evaluation,scikit-learn", 90, false, 5],
  ["scikit-learn User Guide", "scikit-learn", "https://scikit-learn.org/stable/user_guide.html", "docs", "scikit-learn,machine-learning,model-evaluation,feature-engineering", 20, true, 5],
  ["Kaggle Competitions (Getting Started)", "Kaggle", "https://www.kaggle.com/competitions", "practice", "machine-learning,feature-engineering,pandas,model-evaluation", 50, true, 4],
  ["Practical Deep Learning for Coders", "fast.ai", "https://course.fast.ai/", "course", "deep-learning,pytorch,computer-vision,nlp", 70, true, 5],
  ["Dive into Deep Learning (D2L)", "Zhang, Lipton, Li, Smola", "https://d2l.ai/", "book", "deep-learning,pytorch,math-stats", 60, true, 5],
  ["PyTorch Tutorials", "PyTorch", "https://pytorch.org/tutorials/", "docs", "pytorch,deep-learning", 20, true, 4],
  ["Hugging Face NLP Course", "Hugging Face", "https://huggingface.co/learn/nlp-course", "course", "nlp,deep-learning,fine-tuning,generative-ai", 35, true, 5],
  ["Made With ML — MLOps Course", "Goku Mohandas", "https://madewithml.com/", "course", "mlops,machine-learning,docker,ci-cd,model-evaluation", 40, true, 5],
  ["Google ML Crash Course", "Google", "https://developers.google.com/machine-learning/crash-course", "course", "machine-learning,model-evaluation,feature-engineering", 20, true, 4],
  ["Fairlearn & Google Responsible AI Practices", "Google / Microsoft", "https://ai.google/responsibility/responsible-ai-practices/", "docs", "ai-ethics,machine-learning", 6, true, 4],

  // GenAI / LLM
  ["DeepLearning.AI Short Courses", "DeepLearning.AI", "https://www.deeplearning.ai/short-courses/", "course", "llm-engineering,prompt-engineering,rag,ai-agents,vector-db,generative-ai", 30, true, 5],
  ["Anthropic Prompt Engineering Guide", "Anthropic", "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview", "docs", "prompt-engineering,llm-engineering,generative-ai", 8, true, 5],
  ["OpenAI Cookbook", "OpenAI", "https://cookbook.openai.com/", "docs", "llm-engineering,prompt-engineering,rag,vector-db,ai-agents", 16, true, 5],
  ["LangChain Documentation", "LangChain", "https://python.langchain.com/docs/introduction/", "docs", "llm-engineering,rag,ai-agents,vector-db", 14, true, 4],
  ["Pinecone Learning Center — Vector Search", "Pinecone", "https://www.pinecone.io/learn/", "article", "vector-db,rag,nlp", 10, true, 4],
  ["Model Context Protocol Docs", "Anthropic", "https://modelcontextprotocol.io/", "docs", "ai-agents,llm-engineering,api-design", 8, true, 4],
  ["Evaluating LLM Applications", "Hamel Husain", "https://hamel.dev/blog/posts/evals/", "article", "model-evaluation,llm-engineering,prompt-engineering", 5, true, 5],

  // cloud / devops
  ["AWS Skill Builder — Cloud Practitioner", "AWS", "https://skillbuilder.aws/", "course", "aws,cloud-architecture,networking", 25, true, 4],
  ["Docker Official Getting Started", "Docker", "https://docs.docker.com/get-started/", "docs", "docker,linux-cli", 10, true, 5],
  ["Kubernetes Documentation & Tutorials", "CNCF", "https://kubernetes.io/docs/tutorials/", "docs", "kubernetes,docker,networking", 25, true, 5],
  ["HashiCorp Terraform Tutorials", "HashiCorp", "https://developer.hashicorp.com/terraform/tutorials", "course", "terraform,aws,cloud-architecture", 18, true, 5],
  ["GitHub Actions Documentation", "GitHub", "https://docs.github.com/en/actions", "docs", "ci-cd,git,docker,testing", 10, true, 4],
  ["Google SRE Book", "Google", "https://sre.google/sre-book/table-of-contents/", "book", "sre,monitoring,incident-response,system-design", 30, true, 5],
  ["Computer Networking: A Top-Down Approach (lectures)", "Kurose & Ross", "https://gaia.cs.umass.edu/kurose_ross/videos/1/", "video", "networking", 25, true, 4],
  ["Prometheus & Grafana Docs", "CNCF / Grafana Labs", "https://prometheus.io/docs/introduction/overview/", "docs", "monitoring,sre,docker", 12, true, 4],
  ["Linux Journey", "Linux Journey", "https://linuxjourney.com/", "course", "linux-cli,bash-scripting,networking", 14, true, 4],

  // security
  ["PortSwigger Web Security Academy", "PortSwigger", "https://portswigger.net/web-security", "practice", "app-security,pentesting,backend-security,security-fundamentals", 50, true, 5],
  ["TryHackMe — Learning Paths", "TryHackMe", "https://tryhackme.com/paths", "practice", "security-fundamentals,pentesting,incident-response,linux-cli,network-security", 60, true, 5],
  ["OWASP Top 10", "OWASP", "https://owasp.org/www-project-top-ten/", "docs", "app-security,backend-security,security-fundamentals", 6, true, 5],
  ["MITRE ATT&CK Framework", "MITRE", "https://attack.mitre.org/", "docs", "siem,incident-response,security-fundamentals,network-security", 10, true, 5],
  ["Crypto 101", "Laurens Van Houtven", "https://www.crypto101.io/", "book", "cryptography,security-fundamentals", 12, true, 4],

  // mobile
  ["Android Basics with Compose", "Google", "https://developer.android.com/courses/android-basics-compose/course", "course", "android-dev,kotlin,mobile-ux", 60, true, 5],
  ["Kotlin Documentation", "JetBrains", "https://kotlinlang.org/docs/home.html", "docs", "kotlin,oop", 16, true, 4],
  ["React Native Docs", "Meta", "https://reactnative.dev/docs/getting-started", "docs", "react-native,react,mobile-ux", 14, true, 4],
  ["Flutter Codelabs", "Google", "https://docs.flutter.dev/codelabs", "course", "flutter,mobile-ux", 20, true, 4],

  // design
  ["Figma Learn — Design Fundamentals", "Figma", "https://help.figma.com/hc/en-us/categories/360002051613", "course", "figma,ui-design,prototyping,design-systems", 14, true, 5],
  ["Refactoring UI", "Steve Schoger & Adam Wathan", "https://www.refactoringui.com/", "book", "ui-design,design-systems,html-css", 10, false, 5],
  ["Nielsen Norman Group Articles", "NN/g", "https://www.nngroup.com/articles/", "article", "ux-research,usability-testing,interaction-design,information-architecture", 20, true, 5],
  ["Laws of UX", "Jon Yablonski", "https://lawsofux.com/", "article", "ui-design,interaction-design,ux-research", 4, true, 4],
  ["Google UX Design Certificate", "Google / Coursera", "https://www.coursera.org/professional-certificates/google-ux-design", "course", "ux-research,ui-design,figma,prototyping,usability-testing", 120, false, 4],

  // product & business
  ["Lenny's Newsletter — Product Resources", "Lenny Rachitsky", "https://www.lennysnewsletter.com/", "article", "product-thinking,roadmapping,metrics-analytics,go-to-market", 15, true, 5],
  ["Inspired: How to Create Tech Products Customers Love", "Marty Cagan", "https://www.svpg.com/inspired-how-to-create-products-customers-love/", "book", "product-thinking,requirements,stakeholder-management", 14, false, 5],
  ["Amplitude — Product Analytics Academy", "Amplitude", "https://amplitude.com/blog/product-analytics", "article", "metrics-analytics,data-analysis,product-thinking", 8, true, 4],
  ["Atlassian Agile Coach", "Atlassian", "https://www.atlassian.com/agile", "docs", "agile-scrum,requirements,collaboration", 8, true, 4],
  ["BABOK-aligned BA Fundamentals (Microsoft Learn)", "Microsoft", "https://learn.microsoft.com/en-us/training/", "course", "requirements,business-acumen,stakeholder-management,excel", 20, true, 4],

  // professional
  ["Tech Interview Handbook", "Yangshun Tay", "https://www.techinterviewhandbook.org/", "docs", "interviewing,dsa,portfolio-building,communication", 14, true, 5],
  ["Google Technical Writing Courses", "Google", "https://developers.google.com/tech-writing", "course", "technical-writing,communication", 8, true, 5],
  ["How to Build a Portfolio That Gets You Hired", "roadmap.sh", "https://roadmap.sh/", "docs", "portfolio-building,networking-career,adaptability", 6, true, 4],
  ["Crucial Conversations", "Patterson et al.", "https://cruciallearning.com/crucial-conversations-book/", "book", "communication,stakeholder-management,collaboration,leadership", 10, false, 4],

  // coverage fill — every skill in the graph should have at least one route in
  ["Microsoft Learn — C# and .NET", "Microsoft", "https://learn.microsoft.com/en-us/dotnet/csharp/", "docs", "csharp,dotnet,oop", 25, true, 4],
  ["Vue.js Official Guide", "Vue", "https://vuejs.org/guide/introduction.html", "docs", "vue,javascript", 16, true, 4],
  ["Angular Tutorial & Docs", "Google", "https://angular.dev/tutorials", "docs", "angular,typescript", 22, true, 4],
  ["Vite Guide", "Vite", "https://vite.dev/guide/", "docs", "build-tooling,javascript", 6, true, 4],
  ["Flask Mega-Tutorial", "Miguel Grinberg", "https://blog.miguelgrinberg.com/post/the-flask-mega-tutorial-part-i-hello-world", "course", "flask,python,api-design", 24, true, 5],
  ["Redis University", "Redis", "https://university.redis.io/", "course", "redis,caching,nosql", 12, true, 4],
  ["Socket.IO Docs & Realtime Patterns", "Socket.IO", "https://socket.io/docs/v4/", "docs", "websockets,nodejs", 8, true, 4],
  ["Tableau Free Training Videos", "Tableau", "https://www.tableau.com/learn/training/", "video", "tableau,data-visualization", 16, true, 4],
  ["TensorFlow Tutorials", "Google", "https://www.tensorflow.org/tutorials", "docs", "tensorflow,deep-learning", 18, true, 4],
  ["Spinning Up in Deep RL", "OpenAI", "https://spinningup.openai.com/", "course", "reinforcement-learning,deep-learning,math-stats", 40, true, 5],
  ["Microsoft Learn — Azure Fundamentals", "Microsoft", "https://learn.microsoft.com/en-us/training/azure/", "course", "azure,cloud-architecture,networking", 22, true, 4],
  ["Google Cloud Skills Boost", "Google", "https://www.cloudskillsboost.google/", "course", "gcp,cloud-architecture,serverless", 25, true, 4],
  ["AWS Serverless Developer Guide", "AWS", "https://docs.aws.amazon.com/serverless/", "docs", "serverless,aws,api-design", 10, true, 4],
  ["ISO 27001 & SOC 2 Explained", "Vanta / ISO", "https://www.iso.org/standard/27001", "article", "grc,security-fundamentals", 6, true, 3],
  ["Apple — Develop in Swift / SwiftUI Tutorials", "Apple", "https://developer.apple.com/tutorials/swiftui", "course", "ios-dev,swift,mobile-ux", 40, true, 5],
  ["R for Data Science (2e)", "Wickham & Grolemund", "https://r4ds.hadley.nz/", "book", "r-lang,data-analysis,data-visualization", 35, true, 5],
  ["Strategyzer — Value Proposition & Market Fit", "Strategyzer", "https://www.strategyzer.com/library", "article", "market-research,go-to-market,business-acumen", 8, true, 4],
  ["Deep Work / Make Time — practical summaries", "Cal Newport", "https://calnewport.com/writing/", "article", "time-management,ownership,adaptability", 6, true, 4],
  ["The Pragmatic Programmer", "Hunt & Thomas", "https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/", "book", "ownership,critical-thinking,debugging,collaboration", 14, false, 5],
  ["Thinking in Bets / Structured Reasoning", "Farnam Street", "https://fs.blog/mental-models/", "article", "critical-thinking,problem-solving,product-thinking", 8, true, 4],
];

export const RESOURCES: Resource[] = ROWS.map((r, i) => ({
  id: `res-${String(i + 1).padStart(3, "0")}`,
  title: r[0],
  provider: r[1],
  url: r[2],
  type: r[3],
  skills: r[4].split(",").map((s) => s.trim()).filter(Boolean),
  hours: r[5],
  free: r[6],
  rating: r[7],
}));

const BY_SKILL = RESOURCES.reduce<Record<string, Resource[]>>((acc, r) => {
  for (const s of r.skills) (acc[s] ||= []).push(r);
  return acc;
}, {});

export function resourcesForSkill(skillId: string, limit = 3): Resource[] {
  const list = BY_SKILL[skillId] ?? [];
  return [...list]
    .sort((a, b) => b.rating - a.rating || Number(b.free) - Number(a.free))
    .slice(0, limit);
}
