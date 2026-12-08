/* ─────────────────────────────────────────────────────────────────────────────
   RESUME DATA — the only file you edit to change content.

   Bullet markup:  {visible text|id}   links that text to an entry below.
                   {Kafka}             shorthand: id = lowercased text.
   An id is looked up in skills → metrics → concepts, which decides how it is
   highlighted (Stack / Impact / Project) and what opens in the side panel.

   Stable ids matter: Stage 2 attaches a video to an id, Stage 3 feeds the same
   graph to the conversational agent. Rename ids only on purpose.

   Diagram nodes: "Label" or "Label|skillId" (the second makes the node clickable).
   Logos: skills and roles take an optional logo path. Role dashboards are drawn in the
   style of the real tool (grafana · airflow · sisense · streamlit) or show a screenshot
   (site). Their numbers come from the metrics below, never from anywhere else.
   ───────────────────────────────────────────────────────────────────────────── */

window.RESUME = {
  person: {
    name: "Eason Chen",
    headline: "Founder · former Bloomberg infra lead · data & AI engineer",
    email: "eason@JaguarAI.ai",
    linkedin: "https://linkedin.com/in/easonchen19",
    location: "San Francisco, CA",
    pdf: "eason-chen-resume.pdf",
  },

  groups: [
    { id: "lang", label: "Languages" },
    { id: "ai", label: "AI & LLMs" },
    { id: "app", label: "Product & API" },
    { id: "pipe", label: "Pipelines & BI" },
    { id: "db", label: "Databases" },
    { id: "msg", label: "Messaging" },
    { id: "obs", label: "Observability" },
    { id: "cloud", label: "Cloud & infra" },
  ],

  skills: {
    cpp: { label: "C++", group: "lang", logo: "logos/cpp.svg" },
    python: { label: "Python", group: "lang", logo: "logos/python.svg" },
    js: { label: "JavaScript", group: "lang", logo: "logos/js.svg" },
    ts: { label: "TypeScript", group: "lang", logo: "logos/ts.svg" },

    claude: { label: "Claude", group: "ai", logo: "logos/claude.svg" },
    openai: { label: "OpenAI", group: "ai" },
    gemini: { label: "Gemini", group: "ai", logo: "logos/gemini.svg" },
    pytorch: { label: "PyTorch", group: "ai", logo: "logos/pytorch.svg" },
    langchain: { label: "LangChain", group: "ai", logo: "logos/langchain.svg" },
    rag: { label: "RAG", group: "ai" },
    vectorstore: { label: "Vector store", group: "ai" },

    react: { label: "React", group: "app", logo: "logos/react.svg" },
    node: { label: "Node.js", group: "app", logo: "logos/node.svg" },
    streamlit: { label: "Streamlit", group: "app", logo: "logos/streamlit.svg" },
    fastapi: { label: "FastAPI", group: "app", logo: "logos/fastapi.svg" },
    supabase: { label: "Supabase", group: "app", logo: "logos/supabase.svg" },

    pyspark: { label: "PySpark", group: "pipe", logo: "logos/pyspark.svg" },
    databricks: { label: "Databricks", group: "pipe", logo: "logos/databricks.svg" },
    airflow: { label: "Airflow", group: "pipe", logo: "logos/airflow.svg" },
    looker: { label: "Looker", group: "pipe", logo: "logos/looker.svg" },
    sisense: { label: "Sisense", group: "pipe", logo: "logos/sisense.svg" },

    mongodb: { label: "MongoDB", group: "db", logo: "logos/mongodb.svg" },
    sqlserver: { label: "SQL Server", group: "db" },
    cassandra: { label: "Cassandra", group: "db", logo: "logos/cassandra.svg" },
    redis: { label: "Redis", group: "db", logo: "logos/redis.svg" },

    kafka: { label: "Kafka", group: "msg", logo: "logos/kafka.svg" },
    mbus: { label: "MBUS", group: "msg", note: "Bloomberg internal messaging bus" },
    rabbitmq: { label: "RabbitMQ", group: "msg", logo: "logos/rabbitmq.svg" },

    guts: { label: "GUTS", group: "obs", note: "Bloomberg internal metrics system" },
    grafana: { label: "Grafana", group: "obs", logo: "logos/grafana.svg" },
    splunk: { label: "Splunk", group: "obs", logo: "logos/splunk.svg" },
    humio: { label: "Humio", group: "obs", logo: "logos/humio.png", note: "now CrowdStrike Falcon LogScale" },

    aws: { label: "AWS", group: "cloud" },
    s3: { label: "S3", group: "cloud" },
    k8s: { label: "Kubernetes", group: "cloud", logo: "logos/k8s.svg" },
  },

  /* viz: dots {n, unit} · reduction {pct, measure} · hero {} */
  metrics: {
    jaguar_users: { value: ">100", label: "users attracted", viz: { type: "dots", n: 100, unit: "user" }, concept: "jaguar_product" },
    llg_dau: { value: "500+", label: "daily active users", viz: { type: "dots", n: 500, unit: "daily user" }, concept: "llg_product" },
    staleness: { value: "86.77%", label: "less cache data staleness", viz: { type: "reduction", pct: 86.77, measure: "Cache data staleness ratio" }, concept: "cache_redesign" },
    sdbg_engineers: { value: ">1000", label: "internal engineers using it", viz: { type: "dots", n: 1000, unit: "engineer" }, concept: "sdbg" },
    endpoints: { value: ">5", label: "new API endpoints", viz: { type: "dots", n: 5, unit: "endpoint" }, concept: "humanapi_infra" },
    parsers: { value: ">10", label: "data parsers in production", viz: { type: "dots", n: 10, unit: "parser" }, concept: "humanapi_infra" },
    savings: { value: ">$250k", label: "saved in one quarter, plus new revenue", viz: { type: "hero" } },
    records: { value: ">250k", label: "records migrated into CrimeView", viz: { type: "hero" }, concept: "cs_pipelines" },
    tables: { value: ">15", label: "tables designed", viz: { type: "dots", n: 15, unit: "table" }, concept: "sisense_model" },
    sources: { value: ">5", label: "data sources connected", viz: { type: "dots", n: 5, unit: "source" }, concept: "sisense_model" },
    dashboards: { value: "3", label: "quality-monitoring dashboards", viz: { type: "dots", n: 3, unit: "dashboard" } },
    issues: { value: ">35", label: "issues pinpointed and solved", viz: { type: "dots", n: 35, unit: "issue" } },
  },

  concepts: {
    jaguar_product: {
      label: "AI CTO for non-technical founders",
      diagram: { type: "flow", stages: [
        { label: "User", nodes: ["Non-technical founder"] },
        { label: "App", nodes: ["React|react", "Node.js|node", "Supabase|supabase"] },
        { label: "Models", nodes: ["Gemini|gemini", "Claude|claude", "OpenAI|openai"] },
        { label: "Output", nodes: ["What to build · when · at what scale"] },
      ] },
    },
    llg_product: {
      label: "Agentic AI platform for investors",
      diagram: { type: "flow", stages: [
        { label: "Signal", nodes: ["M&A events"] },
        { label: "Agents", nodes: ["Monitor", "Analyze", "PyTorch|pytorch"] },
        { label: "Retrieval", nodes: ["LangChain|langchain", "RAG|rag", "Vector store|vectorstore"] },
        { label: "Serve", nodes: ["FastAPI|fastapi", "React|react", "Streamlit|streamlit"] },
        { label: "Users", nodes: ["Investors · 500+ DAUs"] },
      ] },
    },
    cache_redesign: {
      label: "Cache system redesign",
      diagram: { type: "flow", stages: [
        { label: "Before", nodes: ["Stale cache reads"] },
        { label: "Redesign", nodes: ["Schema overhaul", "Messaging strategy"] },
        { label: "After", nodes: ["Staleness ratio −86.77%"] },
      ] },
    },
    sdbg: {
      label: "Cache invalidation & printing in SDBG <GO>",
      diagram: { type: "flow", stages: [
        { label: "Services", nodes: ["C++ services|cpp"] },
        { label: "Transport", nodes: ["MBUS queues|mbus"] },
        { label: "Clients", nodes: ["BAS clients · JS|js"] },
        { label: "Surface", nodes: ["SDBG <GO>"] },
        { label: "Users", nodes: [">1000 engineers"] },
      ] },
    },
    monitoring: {
      label: "Service & library monitoring pipeline",
      diagram: { type: "flow", caption: "Terabytes of data", stages: [
        { label: "Sources", nodes: ["Services", "Libraries"] },
        { label: "Collect", nodes: ["GUTS metrics|guts", "Logs"] },
        { label: "Visualize", nodes: ["Grafana|grafana"] },
        { label: "Outcome", nodes: ["Faster system · issues prevented"] },
      ] },
    },
    fanout: {
      label: "Messaging strategy redesign",
      diagram: { type: "fanout", source: "Publisher", clients: 9,
        properties: ["High fan-out", "Reliable distribution", "Dynamic client management"] },
    },
    humanapi_infra: {
      label: "Distributed data infrastructure",
      diagram: { type: "flow", caption: "Streaming + batch on AWS", stages: [
        { label: "Ingest", nodes: ["Kafka|kafka", "RabbitMQ|rabbitmq"] },
        { label: "Process", nodes: ["Databricks|databricks", "PySpark|pyspark", "Airflow|airflow"] },
        { label: "Serve", nodes: ["MongoDB|mongodb", "SQL Server|sqlserver", "Cassandra|cassandra"] },
        { label: "Analyze", nodes: ["Looker|looker"] },
      ] },
    },
    cs_pipelines: {
      label: "Three data pipelines into CrimeView",
      diagram: { type: "flow", stages: [
        { label: "Sources", nodes: ["SQL Server|sqlserver", "S3|s3"] },
        { label: "Pipelines", nodes: ["Pipeline 1", "Pipeline 2", "Pipeline 3"] },
        { label: "Target", nodes: ["CrimeView DB · >250k records"] },
      ] },
    },
    sisense_model: {
      label: "Data modeling in Sisense",
      diagram: { type: "flow", stages: [
        { label: "Sources", nodes: [">5 data sources"] },
        { label: "Model", nodes: ["Schema · >15 tables"] },
        { label: "Platform", nodes: ["Sisense|sisense"] },
        { label: "Consumers", nodes: ["Analytics", "ML pipelines"] },
      ] },
    },
  },

  roles: [
    {
      id: "jaguar", company: "Jaguar AI", short: "Jaguar AI", abbr: "Jaguar", title: "Founder",
      start: "2025-12", end: null, location: "San Francisco, CA", kind: "founder",
      primary: "jaguar_product",
      logo: "logos/co-jaguar.png", logoShape: "square", url: "https://www.jaguarai.ai/",
      dashboard: { tool: "site", title: "Live product", url: "https://www.jaguarai.ai/", image: "shots/jaguarai.jpg", captured: "Dec 2026" },
      bullets: [
        "JaguarAI is an {AI CTO for non-technical founders|jaguar_product}, guiding when to build what, and at what scale.",
        "Conducted market and tech research to build the product end to end, attracting {>100 users|jaguar_users}.",
        "Built with {React}, {Node.js|node}, {Python}, {Supabase}, {Gemini}, {Claude}, {OpenAI} and cloud services.",
      ],
    },
    {
      id: "llg", company: "LLG AI", short: "LLG AI", abbr: "LLG", title: "Co-Founder & CTO",
      start: "2024-11", end: "2025-07", location: "New York, NY", kind: "founder",
      primary: "llg_product",
      dashboard: {
        tool: "streamlit", title: "M&A event monitor", file: "app.py",
        caption: "Agentic AI for investors · RAG over a vector store",
        metrics: [{ label: "Daily active users", metric: "llg_dau" }, { label: "Built", value: "End to end", sub: "frontend · backend · models · DB" }],
        steps: ["Monitor M&A events", "Retrieve context with RAG", "Analyze with AI agents", "Brief investors"],
        skills: ["streamlit"],
      },
      bullets: [
        "LLG is an {agentic AI platform for investors|llg_product}, where M&A events are monitored and analyzed by AI.",
        "In charge of the entire development — frontend, backend, models and database — growing to {500+ DAUs|llg_dau}.",
        "Technical stack: {PyTorch}, {React}, {Streamlit}, {FastAPI}, {Python}, {AWS}, {LangChain}, {RAG}, {vector store|vectorstore}.",
      ],
    },
    {
      id: "bloomberg", company: "Bloomberg LP", short: "Bloomberg", abbr: "Bloomberg", title: "Senior Software Engineer / Infra Lead",
      start: "2022-08", end: "2024-08", location: "New York, NY", kind: "engineer",
      primary: "sdbg",
      logo: "logos/co-bloomberg.svg",
      dashboard: {
        tool: "grafana", title: "SDBG <GO> · cache health", folder: "Infra",
        panels: [
          { type: "stat", title: "Cache staleness ratio", metric: "staleness", display: "−86.77%", sub: "after the redesign", color: "green" },
          { type: "stat", title: "SDBG <GO> users", metric: "sdbg_engineers", sub: "internal engineers", color: "blue" },
          { type: "step", title: "Staleness ratio · indexed, before = 100", metric: "staleness", from: 100, to: 13.23 },
          { type: "stat", title: "Monitoring pipeline", concept: "monitoring", display: "TBs", sub: "GUTS metrics · logs", color: "purple" },
          { type: "stat", title: "Messaging redesign", concept: "fanout", display: "Fan-out", sub: "reliable · dynamic clients", color: "orange" },
        ],
        skills: ["grafana", "guts"],
      },
      bullets: [
        "Led a {system redesign|cache_redesign} that significantly improved system performance by reducing cache data staleness ratio by {86.77%|staleness}, achieved through the strategic overhaul of schema design and messaging strategies.",
        "Implemented an innovative {cache invalidation and printing feature in SDBG <GO>|sdbg} using messaging queues/{MBUS}, BAS clients/{JS}, and services/{C++|cpp}, which is being used by {>1000 internal engineers|sdbg_engineers}.",
        "Established a robust {service and library monitoring pipeline|monitoring} to collect, visualize and analyze terabytes of data to improve system performance and prevent future issues with {GUTS} metrics, logs and {Grafana}.",
        "Conducted a {messaging strategy redesign|fanout} for the system, ensuring high fanout, reliable data distribution and dynamic client management, which ultimately bolstered system responsiveness and stability.",
        "Technologies: {C++|cpp}, {Python}, {JS}, {TS}, {GUTS}, {Grafana}, {Redis}, {Kafka}, {MBUS}, {Splunk}, {Humio}, {K8s|k8s}.",
      ],
    },
    {
      id: "humanapi", company: "Human API", short: "Human API", abbr: "Human API", title: "Software Engineer, Data",
      start: "2021-05", end: "2022-06", location: "San Francisco, CA", kind: "engineer",
      primary: "humanapi_infra",
      logo: "logos/co-humanapi.png",
      dashboard: {
        tool: "airflow", dag: "health_data_pipelines", tags: ["streaming", "batch"],
        levels: [
          [{ id: "consume_kafka", op: "PythonOperator", skill: "kafka" }, { id: "consume_rabbitmq", op: "PythonOperator", skill: "rabbitmq" }],
          [{ id: "parse_records", op: "SparkSubmitOperator", skill: "pyspark" }],
          [{ id: "transform", op: "DatabricksSubmitRunOperator", skill: "databricks" }],
          [{ id: "data_quality_checks", op: "PythonOperator" }],
          [{ id: "load_mongodb", op: "PythonOperator", skill: "mongodb" }, { id: "load_sql_server", op: "PythonOperator", skill: "sqlserver" }],
          [{ id: "refresh_looker", op: "PythonOperator", skill: "looker" }],
        ],
        outcomes: ["parsers", "endpoints", "savings"],
        skills: ["airflow"],
      },
      bullets: [
        "Designed {distributed data infrastructure and pipelines|humanapi_infra} with {Databricks} and {AWS} services, simultaneously managed company-wide data quality, guaranteeing data accuracy and consistency.",
        "Improved the efficiency of the streaming and batch pipelines by parsing terabytes of data, developing {>5|endpoints} additional API endpoints on {MongoDB} and {SQL Server|sqlserver}, and deploying {>10 data parsers|parsers} into production.",
        "Generated savings of {>$250k|savings} and additional revenue in the last quarter by enhancing the efficiency and performance of the data pipeline.",
        "Techniques: {Python}, {PySpark}, {Databricks}, {Airflow}, {Looker}, {MongoDB}, {RabbitMQ}, {Kafka}, {Cassandra}.",
      ],
    },
    {
      id: "centralsquare", company: "CentralSquare Technologies", short: "CentralSquare", abbr: "CentralSq", title: "Software Engineer, QA",
      start: "2019-04", end: "2021-05", location: "Remote, US", kind: "engineer",
      primary: "cs_pipelines",
      logo: "logos/co-centralsquare.svg", mark: "logos/co-centralsquare-mark.svg",
      dashboard: {
        tool: "sisense", title: "CrimeView migration & data quality",
        widgets: [
          { title: "Records migrated", metric: "records" },
          { title: "Data pipelines", value: "3", sub: "SQL Server · S3" },
          { title: "Tables designed", metric: "tables" },
          { title: "Sources connected", metric: "sources" },
          { title: "Quality dashboards", metric: "dashboards", sub: "with alerts" },
          { title: "Issues pinpointed", metric: "issues" },
        ],
        skills: ["sisense"],
      },
      bullets: [
        "In charge of {3 data pipelines|cs_pipelines} with {SQL Server|sqlserver}, {S3} and migrated {>250k records|records} into the CrimeView database.",
        "Designed data schema, built {>15 tables|tables} and performed {data modeling|sisense_model} cooperatively with developers in {Sisense} by connecting {>5 data sources|sources} to serve data analytics purposes and machine learning pipelines.",
        "Built {3 quality monitoring dashboards|dashboards} with alerts, pinpointed {>35 issues|issues} and provided technical solutions.",
      ],
    },
  ],

  education: [
    { school: "Columbia University", note: "(dropped)", date: "2024-08", dateLabel: "Aug. 2024" },
    { school: "University of North Carolina", note: "", date: "2018-12", dateLabel: "Dec. 2018", detail: "Computer Science", honor: "Full Scholarship" },
  ],

  overview: {
    impact: ["staleness", "savings", "sdbg_engineers", "llg_dau", "records", "jaguar_users"],
  },
};
