/**
 * Trajectory skill graph.
 *
 * Every skill is a node in a directed acyclic graph. `prereqs` edges are what
 * let the planner topologically sort a roadmap instead of dumping a flat list,
 * and `hours` is the baseline study time to move a skill from 0 -> 70 (the
 * level we treat as "job ready"). `demand` is a market-weight multiplier used
 * when we rank which gaps are worth closing first.
 */

export type SkillCategory =
  | "foundations"
  | "language"
  | "frontend"
  | "backend"
  | "data"
  | "ai"
  | "cloud"
  | "security"
  | "mobile"
  | "design"
  | "product"
  | "professional";

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  /** Baseline hours from zero to level 70 ("job ready"). */
  hours: number;
  /** 0-1 market demand weight, used to prioritise gaps. */
  demand: number;
  prereqs: string[];
  aliases: string[];
  blurb: string;
}

export const CATEGORY_META: Record<
  SkillCategory,
  { label: string; color: string; short: string }
> = {
  foundations: { label: "Foundations", color: "#818cf8", short: "FND" },
  language: { label: "Languages", color: "#22d3ee", short: "LNG" },
  frontend: { label: "Frontend", color: "#38bdf8", short: "FE" },
  backend: { label: "Backend", color: "#34d399", short: "BE" },
  data: { label: "Data & Analytics", color: "#fbbf24", short: "DAT" },
  ai: { label: "AI / ML", color: "#f472b6", short: "AI" },
  cloud: { label: "Cloud & DevOps", color: "#a78bfa", short: "OPS" },
  security: { label: "Security", color: "#fb7185", short: "SEC" },
  mobile: { label: "Mobile", color: "#2dd4bf", short: "MOB" },
  design: { label: "Design", color: "#c084fc", short: "DSN" },
  product: { label: "Product", color: "#fb923c", short: "PRD" },
  professional: { label: "Professional", color: "#94a3b8", short: "PRO" },
};

type Row = [
  id: string,
  name: string,
  category: SkillCategory,
  hours: number,
  demand: number,
  prereqs: string,
  aliases: string,
  blurb: string,
];

const ROWS: Row[] = [
  // ---------------------------------------------------------------- foundations
  ["programming-fundamentals", "Programming Fundamentals", "foundations", 70, 0.95, "", "coding basics,programming basics,fundamentals of programming", "Variables, control flow, functions — the grammar every other skill is written in."],
  ["problem-solving", "Problem Solving", "foundations", 50, 0.92, "programming-fundamentals", "analytical thinking,logical reasoning,aptitude", "Breaking messy problems into solvable pieces under time pressure."],
  ["dsa", "Data Structures & Algorithms", "foundations", 160, 0.93, "programming-fundamentals,problem-solving", "data structures,algorithms,ds algo,dsa,leetcode,competitive programming", "The single biggest lever in Indian tech hiring loops."],
  ["oop", "Object-Oriented Design", "foundations", 45, 0.78, "programming-fundamentals", "oops,object oriented,object-oriented programming,solid principles", "Modelling a domain with classes, interfaces and SOLID boundaries."],
  ["git", "Git & Version Control", "foundations", 20, 0.9, "programming-fundamentals", "github,version control,gitlab,source control,git flow,git", "Branching, reviewing and shipping without destroying your team's work."],
  ["linux-cli", "Linux & Command Line", "foundations", 30, 0.74, "", "bash,shell,terminal,unix,command line,linux", "Navigating servers, pipes and processes without a GUI."],
  ["testing", "Testing & QA", "foundations", 45, 0.76, "programming-fundamentals", "unit testing,jest,pytest,tdd,test automation,junit,testing,qa", "Unit, integration and end-to-end tests that catch bugs before users do."],
  ["debugging", "Debugging & Profiling", "foundations", 30, 0.72, "programming-fundamentals", "troubleshooting,profiling,root cause analysis,debugging", "Reading stack traces and bisecting a failure to its real cause."],
  ["system-design", "System Design", "backend", 110, 0.88, "api-design,database-design,caching", "hld,lld,high level design,scalability,distributed systems,architecture", "Trading off latency, cost and consistency at interview-level depth."],
  ["math-stats", "Mathematics & Statistics", "foundations", 90, 0.7, "", "statistics,probability,linear algebra,calculus,maths,stats,mathematics", "Probability, linear algebra and inference — the floor under all ML."],
  ["critical-thinking", "Critical Thinking", "professional", 30, 0.74, "", "reasoning,first principles,structured thinking", "Separating evidence from assumption before committing to a plan."],

  // ------------------------------------------------------------------ languages
  ["python", "Python", "language", 80, 0.96, "programming-fundamentals", "python3,py,python programming", "The default language of data, AI and fast backend prototyping."],
  ["javascript", "JavaScript", "language", 90, 0.94, "programming-fundamentals", "js,es6,ecmascript,vanilla js", "Runs every browser on earth and most of the modern backend too."],
  ["typescript", "TypeScript", "language", 45, 0.89, "javascript", "ts,typed javascript", "Types that turn runtime surprises into compile-time errors."],
  ["java", "Java", "language", 110, 0.85, "programming-fundamentals,oop", "core java,java8,jdk,j2ee", "Still the backbone of Indian enterprise and product-company backends."],
  ["cpp", "C++", "language", 120, 0.7, "programming-fundamentals", "c++,cpp,c plus plus,stl", "Systems, game engines and competitive programming performance."],
  ["c-lang", "C", "language", 70, 0.55, "programming-fundamentals", "c programming,ansi c", "Memory, pointers and what your abstractions actually compile to."],
  ["go", "Go", "language", 60, 0.72, "programming-fundamentals", "golang,go lang", "Concurrency and tiny binaries for cloud-native services."],
  ["rust", "Rust", "language", 100, 0.6, "programming-fundamentals", "rust lang", "Memory safety without a garbage collector, for systems work."],
  ["csharp", "C#", "language", 90, 0.66, "programming-fundamentals,oop", "c sharp,.net c#,dotnet c#", "Enterprise, Unity games and the whole .NET ecosystem."],
  ["sql", "SQL", "language", 50, 0.95, "", "mysql,postgres queries,sql queries,tsql,plsql", "The one query language every data, backend and analyst role expects."],
  ["r-lang", "R", "language", 50, 0.4, "math-stats", "r programming,rstudio,tidyverse", "Statistical computing and research-grade visualisation."],
  ["bash-scripting", "Shell Scripting", "cloud", 25, 0.6, "linux-cli", "bash scripting,shell script,zsh,automation scripts", "Gluing ops tasks together so you never do them twice."],
  ["kotlin", "Kotlin", "language", 70, 0.6, "programming-fundamentals,oop", "kotlin lang", "The modern default for Android development."],
  ["swift", "Swift", "language", 75, 0.52, "programming-fundamentals,oop", "swiftui,swift lang", "Apple's language for iOS, iPadOS and macOS apps."],

  // ------------------------------------------------------------------- frontend
  ["html-css", "HTML & CSS", "frontend", 55, 0.86, "", "html5,css3,scss,sass,markup,styling,html,css", "Semantic structure and layout — flexbox, grid and the cascade."],
  ["responsive-design", "Responsive Design", "frontend", 25, 0.78, "html-css", "mobile first,media queries,adaptive layout", "One codebase that holds up from a 360px phone to a 4K monitor."],
  ["react", "React", "frontend", 95, 0.93, "javascript,html-css", "react.js,reactjs,react js,react hooks", "Component-driven UI — the most in-demand frontend skill in India."],
  ["nextjs", "Next.js", "frontend", 55, 0.8, "react", "next js,next.js,app router,ssr react", "Server components, routing and rendering strategy on top of React."],
  ["vue", "Vue.js", "frontend", 70, 0.52, "javascript,html-css", "vue js,vuejs,nuxt", "A gentler reactive framework with excellent ergonomics."],
  ["angular", "Angular", "frontend", 100, 0.55, "typescript,html-css", "angularjs,angular 2,ng", "Opinionated, batteries-included framework common in enterprise."],
  ["tailwind", "Tailwind CSS", "frontend", 18, 0.7, "html-css", "tailwindcss,utility css", "Utility-first styling that keeps design systems consistent."],
  ["state-management", "Frontend State Management", "frontend", 35, 0.7, "react", "redux,zustand,context api,recoil,mobx", "Keeping complex client state predictable instead of tangled."],
  ["web-performance", "Web Performance", "frontend", 40, 0.68, "javascript,browser-apis", "core web vitals,lighthouse,page speed,optimization", "Shaving seconds off load time — directly tied to revenue."],
  ["accessibility", "Accessibility (a11y)", "frontend", 30, 0.62, "html-css", "a11y,wcag,aria,screen reader", "Building for keyboard, screen-reader and low-vision users."],
  ["browser-apis", "Browser & Web APIs", "frontend", 35, 0.64, "javascript", "dom,fetch api,web storage,service worker,web api,web apis", "DOM, storage, workers and the platform under the framework."],
  ["build-tooling", "Build Tooling", "frontend", 25, 0.58, "javascript", "webpack,vite,bundler,esbuild,rollup", "Bundling, code-splitting and a dev loop that stays fast."],
  ["ui-animation", "UI Animation", "frontend", 25, 0.5, "html-css", "framer motion,gsap,css animation,motion design", "Motion that communicates state instead of just decorating."],

  // -------------------------------------------------------------------- backend
  ["api-design", "API Design", "backend", 40, 0.85, "programming-fundamentals", "rest,restful,api development,http api,openapi", "Resources, verbs, versioning and contracts other teams can trust."],
  ["rest-api", "REST APIs", "backend", 35, 0.88, "api-design", "rest api,restful services,http", "The default integration surface of almost every product."],
  ["graphql", "GraphQL", "backend", 40, 0.55, "api-design", "apollo,graph ql", "Client-shaped queries when REST endpoints multiply out of control."],
  ["nodejs", "Node.js", "backend", 70, 0.86, "javascript", "node,node js,nodejs runtime", "JavaScript on the server with an event loop built for I/O."],
  ["express", "Express.js", "backend", 25, 0.72, "nodejs,rest-api", "expressjs,express js,nest js,nestjs", "The minimal Node framework most Indian startups still ship on."],
  ["django", "Django", "backend", 70, 0.68, "python,relational-db", "django rest framework,drf", "Batteries-included Python web framework with an ORM and admin."],
  ["fastapi", "FastAPI", "backend", 35, 0.74, "python,api-design", "fast api,pydantic", "Async Python APIs with typed validation and free OpenAPI docs."],
  ["flask", "Flask", "backend", 30, 0.55, "python,api-design", "flask api", "A micro-framework that stays out of the way for small services."],
  ["spring-boot", "Spring Boot", "backend", 90, 0.74, "java,rest-api", "spring,springboot,spring mvc", "The enterprise Java standard for production services."],
  ["dotnet", "ASP.NET Core", "backend", 80, 0.5, "csharp,rest-api", ".net core,aspnet,asp.net", "Microsoft's cross-platform server stack."],
  ["authentication", "Auth & Identity", "backend", 40, 0.8, "rest-api", "oauth,jwt,sso,authorization,auth0,rbac,auth", "Sessions, tokens, OAuth and not leaking your users' accounts."],
  ["caching", "Caching Strategies", "backend", 30, 0.72, "rest-api", "redis cache,cdn,memcached,cache invalidation", "Where to put a cache, and how to invalidate it without lying."],
  ["message-queues", "Message Queues & Events", "backend", 45, 0.68, "rest-api", "kafka,rabbitmq,sqs,pubsub,event driven,message queues", "Decoupling services so a slow consumer can't take the site down."],
  ["microservices", "Microservices", "backend", 60, 0.65, "rest-api,docker", "service oriented,distributed services", "Splitting a monolith only where the org actually needs seams."],
  ["websockets", "Realtime & WebSockets", "backend", 30, 0.55, "nodejs", "socket.io,web socket,realtime,sse,websockets", "Live cursors, chat and dashboards that push instead of poll."],
  ["backend-security", "Backend Security", "backend", 45, 0.78, "rest-api,authentication", "owasp,secure coding,sql injection,xss", "OWASP Top 10 defences baked in rather than bolted on."],

  // ------------------------------------------------------------------- database
  ["database-design", "Database Design", "data", 45, 0.84, "sql", "schema design,normalization,erd,data modelling,data modeling", "Schemas and indexes that still perform at a million rows."],
  ["relational-db", "Relational Databases", "data", 45, 0.88, "sql", "postgresql,postgres,mysql,oracle,rdbms,sqlite", "Transactions, joins and the guarantees you give up when you leave them."],
  ["nosql", "NoSQL Databases", "data", 35, 0.66, "database-design", "mongodb,dynamodb,cassandra,document db,firebase firestore", "Document and wide-column stores, and when they actually fit."],
  ["redis", "Redis", "data", 20, 0.6, "caching", "redis,in-memory store", "Sub-millisecond cache, queue and rate-limiter in one process."],
  ["query-optimization", "Query Optimisation", "data", 35, 0.7, "relational-db", "explain plan,indexing,query tuning,sql tuning", "Reading a query plan and making a slow report instant."],

  // ------------------------------------------------------- data & analytics
  ["data-analysis", "Data Analysis", "data", 70, 0.9, "sql,math-stats", "analytics,exploratory data analysis,eda,data analytics", "Turning a raw table into a decision somebody can act on."],
  ["pandas", "pandas & NumPy", "data", 50, 0.88, "python", "numpy,dataframe,pandas library,pandas", "The workhorse of every Python data pipeline and notebook."],
  ["data-visualization", "Data Visualisation", "data", 40, 0.82, "data-analysis", "matplotlib,seaborn,plotly,charts,dataviz,visualisation", "Charts that reveal the finding instead of hiding it."],
  ["excel", "Excel & Spreadsheets", "data", 30, 0.72, "", "google sheets,spreadsheet,pivot tables,vlookup,excel,spreadsheets", "Still the most-used analytics tool in Indian industry."],
  ["power-bi", "Power BI", "data", 40, 0.74, "data-visualization", "powerbi,dax,power query", "Self-serve dashboards for business teams."],
  ["tableau", "Tableau", "data", 40, 0.62, "data-visualization", "tableau desktop", "Fast visual exploration and executive dashboards."],
  ["etl", "ETL & Data Pipelines", "data", 55, 0.78, "sql,python", "elt,data pipeline,ingestion,data engineering,etl,data pipelines", "Moving data reliably and knowing when it silently broke."],
  ["airflow", "Workflow Orchestration", "data", 35, 0.6, "etl", "apache airflow,dagster,prefect,dag scheduler", "Scheduled DAGs with retries, backfills and alerting."],
  ["spark", "Apache Spark", "data", 60, 0.62, "etl,python", "pyspark,big data,databricks", "Distributed processing when a single machine stops being enough."],
  ["data-warehousing", "Data Warehousing", "data", 45, 0.68, "sql,data-modeling-dim", "snowflake,bigquery,redshift,warehouse", "Columnar stores built for analytics, not transactions."],
  ["data-modeling-dim", "Dimensional Modelling", "data", 35, 0.6, "database-design", "star schema,fact table,kimball,dimension table", "Star schemas that make BI queries obvious and fast."],
  ["dbt", "dbt & Analytics Engineering", "data", 30, 0.55, "sql,data-warehousing", "data build tool,analytics engineering,dbt", "Version-controlled, tested SQL transformations."],
  ["ab-testing", "Experimentation & A/B Testing", "data", 40, 0.7, "math-stats", "ab test,a/b testing,hypothesis testing,experimentation", "Designing a test that can actually prove the thing you claim."],
  ["business-intelligence", "Business Intelligence", "data", 40, 0.7, "data-visualization,sql", "bi,reporting,kpi,dashboarding", "Metric trees and reporting layers a business runs on."],

  // ------------------------------------------------------------------- ai / ml
  ["machine-learning", "Machine Learning", "ai", 130, 0.92, "python,math-stats,pandas", "ml,supervised learning,unsupervised learning,predictive modeling", "Regression, trees and the discipline of not fooling yourself."],
  ["scikit-learn", "scikit-learn", "ai", 35, 0.78, "machine-learning", "sklearn,sci-kit learn", "The fastest path from a dataframe to a validated baseline model."],
  ["feature-engineering", "Feature Engineering", "ai", 40, 0.74, "machine-learning", "feature selection,feature extraction", "Where most of the real accuracy actually comes from."],
  ["model-evaluation", "Model Evaluation", "ai", 35, 0.8, "machine-learning", "cross validation,roc auc,precision recall,metrics,confusion matrix", "Picking the metric that matches the cost of being wrong."],
  ["deep-learning", "Deep Learning", "ai", 120, 0.84, "machine-learning", "neural networks,cnn,rnn,transformers,dl", "Backprop, architectures and training runs that converge."],
  ["pytorch", "PyTorch", "ai", 55, 0.8, "deep-learning", "torch", "The research-default framework for building and training nets."],
  ["tensorflow", "TensorFlow & Keras", "ai", 55, 0.6, "deep-learning", "keras,tf,tensorflow", "Production-leaning deep-learning stack with strong serving tools."],
  ["nlp", "Natural Language Processing", "ai", 75, 0.82, "deep-learning", "natural language processing,text mining,tokenization,spacy", "Making machines useful on messy human text."],
  ["computer-vision", "Computer Vision", "ai", 75, 0.66, "deep-learning", "cv,opencv,image processing,object detection,yolo", "Detection, segmentation and everything pixels can tell you."],
  ["generative-ai", "Generative AI", "ai", 55, 0.93, "deep-learning", "genai,gen ai,diffusion,text generation", "How modern generative models behave, fail and get steered."],
  ["prompt-engineering", "Prompt Engineering", "ai", 25, 0.8, "generative-ai", "prompting,prompt design,few shot", "Structured prompting, evaluation and reliability — not magic words."],
  ["llm-engineering", "LLM Application Engineering", "ai", 70, 0.9, "prompt-engineering,api-design", "llm apps,langchain,llamaindex,openai api,llm ops", "Shipping an LLM feature with latency, cost and eval budgets."],
  ["rag", "Retrieval-Augmented Generation", "ai", 45, 0.86, "llm-engineering,vector-db", "retrieval augmented generation,semantic search,rag pipeline", "Grounding a model in your data so it stops inventing answers."],
  ["vector-db", "Vector Databases & Embeddings", "ai", 30, 0.78, "python", "pinecone,chroma,faiss,weaviate,qdrant,embeddings,pgvector,vector databases,vector database", "Embedding spaces and approximate nearest-neighbour search."],
  ["ai-agents", "AI Agents & Tool Use", "ai", 50, 0.84, "llm-engineering", "agentic,function calling,tool calling,autonomous agents,mcp,ai agents", "Planning loops, tool calls and guardrails that keep them sane."],
  ["fine-tuning", "Fine-tuning & Adaptation", "ai", 50, 0.68, "deep-learning,llm-engineering", "lora,peft,sft,instruction tuning,fine-tuning,finetuning,fine tuning", "LoRA, SFT and knowing when a prompt would have been enough."],
  ["mlops", "MLOps", "ai", 70, 0.78, "machine-learning,docker,ci-cd", "ml ops,model deployment,mlflow,model serving,model monitoring", "Versioning, deploying and monitoring models that drift."],
  ["ai-ethics", "Responsible AI", "ai", 25, 0.6, "machine-learning", "ai ethics,bias,fairness,ai safety,explainability", "Bias, privacy and explainability as engineering requirements."],
  ["reinforcement-learning", "Reinforcement Learning", "ai", 80, 0.45, "deep-learning", "rl,q learning,policy gradient", "Agents that learn from reward rather than labels."],

  // -------------------------------------------------------------- cloud / devops
  ["aws", "AWS", "cloud", 80, 0.9, "linux-cli,networking", "amazon web services,ec2,s3,lambda,aws cloud", "The cloud most Indian employers actually run on."],
  ["azure", "Microsoft Azure", "cloud", 75, 0.7, "linux-cli,networking", "ms azure,azure cloud", "The enterprise cloud of choice for Microsoft-shop employers."],
  ["gcp", "Google Cloud", "cloud", 70, 0.58, "linux-cli,networking", "google cloud platform,gcp cloud,bigquery platform", "Strong data and ML primitives on Google's infrastructure."],
  ["docker", "Docker & Containers", "cloud", 35, 0.88, "linux-cli", "containers,containerization,dockerfile,docker compose,docker", "Reproducible environments that behave the same everywhere."],
  ["kubernetes", "Kubernetes", "cloud", 80, 0.76, "docker,networking", "k8s,eks,helm,container orchestration", "Orchestrating containers once one box stops being enough."],
  ["ci-cd", "CI/CD", "cloud", 35, 0.84, "git", "continuous integration,github actions,jenkins,gitlab ci,pipelines,devops pipeline", "Automated build, test and deploy on every merge."],
  ["terraform", "Infrastructure as Code", "cloud", 45, 0.7, "aws", "iac,terraform,pulumi,cloudformation,ansible", "Infrastructure in version control instead of in someone's memory."],
  ["networking", "Computer Networking", "cloud", 50, 0.72, "", "tcp/ip,dns,http protocol,osi model,load balancer,vpc", "DNS, TLS, load balancers and why the request actually timed out."],
  ["monitoring", "Observability & Monitoring", "cloud", 40, 0.72, "linux-cli", "prometheus,grafana,logging,tracing,datadog,apm,observability,monitoring", "Metrics, logs and traces that find the failure before users call."],
  ["serverless", "Serverless", "cloud", 30, 0.6, "aws", "lambda functions,faas,cloud functions,edge functions", "Event-driven compute with no servers to patch."],
  ["cloud-architecture", "Cloud Architecture", "cloud", 70, 0.74, "aws,system-design", "solution architecture,well architected,cloud design", "Designing for cost, resilience and blast radius."],
  ["sre", "Reliability Engineering", "cloud", 55, 0.64, "monitoring,networking", "sre,site reliability,slo,incident management,on call", "SLOs, error budgets and blameless postmortems."],

  // ------------------------------------------------------------------- security
  ["security-fundamentals", "Security Fundamentals", "security", 50, 0.8, "networking", "cyber security,infosec,information security,security basics", "CIA triad, threat models and how attacks actually chain."],
  ["network-security", "Network Security", "security", 55, 0.7, "security-fundamentals", "firewall,ids,ips,vpn,network defense", "Segmentation, firewalls and detecting lateral movement."],
  ["app-security", "Application Security", "security", 55, 0.76, "security-fundamentals,backend-security", "appsec,secure sdlc,sast,dast", "Finding and fixing vulnerabilities in code you ship."],
  ["pentesting", "Penetration Testing", "security", 70, 0.68, "app-security,linux-cli", "ethical hacking,vapt,burp suite,red team,offensive security", "Authorised offensive testing with a written report at the end."],
  ["cryptography", "Applied Cryptography", "security", 50, 0.58, "security-fundamentals,math-stats", "encryption,tls,pki,hashing,crypto", "Using primitives correctly instead of inventing your own."],
  ["incident-response", "Incident Response", "security", 45, 0.62, "security-fundamentals", "dfir,forensics,soc analyst,threat hunting", "Containing, eradicating and learning from a live breach."],
  ["siem", "SIEM & Threat Detection", "security", 40, 0.6, "incident-response", "splunk,elastic siem,log analysis,detection engineering,siem,threat detection", "Turning noisy logs into detections that page a human."],
  ["grc", "Governance, Risk & Compliance", "security", 35, 0.55, "security-fundamentals", "iso 27001,soc 2,gdpr,dpdp,compliance,audit,governance", "ISO 27001, SOC 2 and India's DPDP Act in practice."],

  // --------------------------------------------------------------------- mobile
  ["android-dev", "Android Development", "mobile", 90, 0.7, "kotlin", "android studio,jetpack compose,android sdk", "Native Android with Compose, lifecycle and the Play pipeline."],
  ["ios-dev", "iOS Development", "mobile", 90, 0.55, "swift", "xcode,uikit,swiftui apps", "Native Apple apps and the App Store review gauntlet."],
  ["react-native", "React Native", "mobile", 55, 0.68, "react", "expo,rn", "One React codebase shipping to both stores."],
  ["flutter", "Flutter", "mobile", 65, 0.66, "programming-fundamentals", "dart,flutter sdk", "Dart-powered cross-platform UI with excellent performance."],
  ["mobile-ux", "Mobile UX Patterns", "mobile", 25, 0.58, "", "mobile design,touch ui,app ux", "Thumb zones, offline states and platform conventions."],

  // --------------------------------------------------------------------- design
  ["ui-design", "UI Design", "design", 60, 0.72, "", "user interface design,visual design,interface design", "Hierarchy, type, colour and spacing that feel intentional."],
  ["ux-research", "UX Research", "design", 50, 0.68, "", "user research,interviews,surveys,discovery research", "Talking to users in a way that produces evidence, not opinions."],
  ["figma", "Figma", "design", 25, 0.74, "", "figma design,auto layout,prototyping tool", "The industry-standard surface for design and handoff."],
  ["design-systems", "Design Systems", "design", 40, 0.64, "ui-design,figma", "component library,style guide,tokens", "Reusable tokens and components that keep a product coherent."],
  ["prototyping", "Prototyping", "design", 25, 0.62, "figma", "wireframe,wireframing,clickable prototype,mockup", "Low-to-high fidelity artefacts that answer a question fast."],
  ["interaction-design", "Interaction Design", "design", 40, 0.6, "ui-design", "ixd,microinteractions,user flows", "States, transitions and feedback across a whole flow."],
  ["usability-testing", "Usability Testing", "design", 30, 0.6, "ux-research", "user testing,moderated testing,heuristic evaluation", "Watching five users fail, then fixing the right thing."],
  ["information-architecture", "Information Architecture", "design", 30, 0.55, "ux-research", "ia,navigation design,card sorting,sitemap", "Structure and naming so people find things without a search bar."],

  // -------------------------------------------------------------------- product
  ["product-thinking", "Product Thinking", "product", 55, 0.82, "critical-thinking", "product sense,product mindset,product management", "Starting from the user's problem and the business constraint."],
  ["requirements", "Requirements & Specs", "product", 35, 0.74, "product-thinking", "prd,brd,user stories,acceptance criteria,specification,requirements", "Writing a spec engineers can build without twenty questions."],
  ["roadmapping", "Prioritisation & Roadmapping", "product", 35, 0.72, "product-thinking", "rice,moscow,prioritization,roadmap,backlog grooming,roadmapping,prioritisation", "Choosing what not to build, defensibly."],
  ["metrics-analytics", "Product Metrics", "product", 40, 0.78, "data-analysis", "north star metric,funnel analysis,retention,aarrr,product analytics,mixpanel", "Instrumenting funnels and reading retention honestly."],
  ["agile-scrum", "Agile & Scrum", "product", 25, 0.7, "", "scrum,kanban,sprint,jira,agile methodology,agile", "Running sprints that ship instead of ceremonies that don't."],
  ["stakeholder-management", "Stakeholder Management", "product", 35, 0.7, "communication", "cross functional,alignment,influence without authority", "Getting alignment across teams that disagree."],
  ["market-research", "Market & User Research", "product", 35, 0.6, "", "competitive analysis,tam sam som,market sizing,customer discovery,user research,market research", "Sizing a market and reading competitors honestly."],
  ["go-to-market", "Go-to-Market", "product", 35, 0.55, "market-research", "gtm,launch strategy,positioning,pricing", "Positioning, pricing and a launch that actually reaches users."],
  ["business-acumen", "Business Acumen", "product", 40, 0.68, "", "unit economics,p&l,business model,revenue model", "Unit economics and how your feature touches the P&L."],

  // --------------------------------------------------------------- professional
  ["communication", "Communication", "professional", 40, 0.9, "", "verbal communication,written communication,soft skills,english communication", "Saying the important thing first, in the listener's language."],
  ["technical-writing", "Technical Writing", "professional", 30, 0.68, "communication", "documentation,docs,readme,api docs", "Docs, RFCs and READMEs that save your team hours."],
  ["collaboration", "Teamwork & Collaboration", "professional", 25, 0.82, "communication", "teamwork,code review,pair programming,peer review,collaboration", "Reviewing code and disagreeing without burning goodwill."],
  ["presentation", "Presentation & Storytelling", "professional", 30, 0.72, "communication", "public speaking,demo,pitching,slides,presentation,storytelling", "Holding a room and landing the point in five minutes."],
  ["time-management", "Time & Task Management", "professional", 20, 0.7, "", "productivity,prioritisation,planning,self management,task management", "Protecting deep work from an endless queue of small things."],
  ["interviewing", "Interview Skills", "professional", 30, 0.86, "communication", "mock interview,hr round,behavioural interview,star method", "Structuring answers so your actual ability shows up."],
  ["portfolio-building", "Portfolio & Personal Brand", "professional", 30, 0.8, "git,technical-writing", "github profile,personal website,linkedin,resume,cv,portfolio,personal brand", "Proof of work that a recruiter can verify in ninety seconds."],
  ["networking-career", "Professional Networking", "professional", 20, 0.66, "communication", "linkedin networking,referrals,cold outreach,community", "Referrals beat applications — this is how you earn them."],
  ["ownership", "Ownership & Initiative", "professional", 25, 0.78, "", "accountability,proactiveness,self starter,ownership", "Closing the loop without being chased."],
  ["adaptability", "Learning Agility", "professional", 25, 0.74, "", "learning how to learn,upskilling,growth mindset", "Getting productive in an unfamiliar stack in days, not months."],
  ["leadership", "Leadership", "professional", 50, 0.62, "communication,ownership", "team lead,people management,mentorship", "Setting direction and growing the people around you."],
];

export const SKILLS: Skill[] = ROWS.map(
  ([id, name, category, hours, demand, prereqs, aliases, blurb]) => ({
    id,
    name,
    category,
    hours,
    demand,
    prereqs: prereqs ? prereqs.split(",").filter(Boolean) : [],
    aliases: aliases ? aliases.split(",").map((a) => a.trim()).filter(Boolean) : [],
    blurb,
  }),
);

export const SKILL_BY_ID: Map<string, Skill> = new Map(SKILLS.map((s) => [s.id, s]));

export function getSkill(id: string): Skill | undefined {
  return SKILL_BY_ID.get(id);
}

export function skillName(id: string): string {
  return SKILL_BY_ID.get(id)?.name ?? id;
}

/**
 * Compact label for tight chart axes.
 *
 * Naively truncating to two words left dangling conjunctions on the radar —
 * "Auth &", "Git &", "Testing &" — which just looks broken. Cutting at the
 * ampersand keeps the meaningful half.
 */
export function shortSkillName(id: string, max = 19): string {
  const full = SKILL_BY_ID.get(id)?.name ?? id;
  const head = full.split(/\s*[&(/]\s*/)[0].trim() || full;
  if (head.length <= max) return head;
  const words = head.split(/\s+/);
  let out = words[0];
  for (const w of words.slice(1)) {
    if ((out + " " + w).length > max) break;
    out += " " + w;
  }
  return out;
}

/**
 * Full transitive prerequisite closure for a skill, nearest-first.
 * Guards against accidental cycles so a bad data edit can't hang the planner.
 */
export function prereqClosure(id: string, seen = new Set<string>()): string[] {
  const skill = SKILL_BY_ID.get(id);
  if (!skill || seen.has(id)) return [];
  seen.add(id);
  const out: string[] = [];
  for (const p of skill.prereqs) {
    if (seen.has(p)) continue;
    out.push(...prereqClosure(p, seen));
    out.push(p);
  }
  return out;
}

/** Depth of a skill in the graph — used to lay out the roadmap DAG. */
export function skillDepth(id: string, memo = new Map<string, number>()): number {
  if (memo.has(id)) return memo.get(id)!;
  const skill = SKILL_BY_ID.get(id);
  if (!skill || skill.prereqs.length === 0) {
    memo.set(id, 0);
    return 0;
  }
  memo.set(id, 0); // cycle guard
  const d = 1 + Math.max(...skill.prereqs.map((p) => skillDepth(p, memo)));
  memo.set(id, d);
  return d;
}
