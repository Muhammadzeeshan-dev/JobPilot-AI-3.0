/**
 * Master skill taxonomy used by seeding, onboarding suggestions and the matching engine.
 * Aliases let the matcher treat "reactjs", "react.js" and "React JS" as the same skill.
 */
export type TaxonomySkill = { name: string; category: string; aliases?: string[] };

export const SKILL_TAXONOMY: TaxonomySkill[] = [
  // Frontend
  { name: "HTML", category: "Frontend", aliases: ["html5", "hypertext markup language"] },
  { name: "CSS", category: "Frontend", aliases: ["css3", "cascading style sheets"] },
  { name: "JavaScript", category: "Frontend", aliases: ["js", "javascript", "es6", "ecmascript"] },
  { name: "TypeScript", category: "Frontend", aliases: ["ts"] },
  { name: "React", category: "Frontend", aliases: ["reactjs", "react.js", "react js", "reactjs"] },
  { name: "Next.js", category: "Frontend", aliases: ["nextjs", "next"] },
  { name: "Vue.js", category: "Frontend", aliases: ["vue", "vuejs", "vuex"] },
  { name: "Angular", category: "Frontend", aliases: ["angularjs"] },
  { name: "Tailwind CSS", category: "Frontend", aliases: ["tailwind"] },
  { name: "Redux", category: "Frontend", aliases: ["redux toolkit", "redux-saga"] },
  { name: "Vite", category: "Frontend" },
  { name: "Webpack", category: "Frontend" },
  { name: "Responsive Design", category: "Frontend", aliases: ["responsive web design"] },
  { name: "Web Accessibility", category: "Frontend", aliases: ["accessibility", "wcag", "aria"] },
  { name: "React Native", category: "Mobile", aliases: ["react-native"] },
  { name: "Flutter", category: "Mobile", aliases: ["dart"] },
  { name: "Kotlin", category: "Mobile" },
  { name: "Swift", category: "Mobile", aliases: ["ios"] },
  // Backend
  { name: "Node.js", category: "Backend", aliases: ["node", "nodejs", "node js"] },
  { name: "Express", category: "Backend", aliases: ["express.js", "expressjs"] },
  { name: "NestJS", category: "Backend", aliases: ["nest"] },
  { name: "Python", category: "Backend", aliases: ["python3"] },
  { name: "Django", category: "Backend" },
  { name: "Flask", category: "Backend" },
  { name: "FastAPI", category: "Backend", aliases: ["fast api"] },
  { name: "Java", category: "Backend" },
  { name: "Spring Boot", category: "Backend", aliases: ["spring", "spring framework"] },
  { name: "C#", category: "Backend", aliases: ["csharp", "c sharp"] },
  { name: ".NET", category: "Backend", aliases: ["dotnet", "asp.net", "asp net core", ".net core"] },
  { name: "PHP", category: "Backend" },
  { name: "Laravel", category: "Backend" },
  { name: "REST APIs", category: "Backend", aliases: ["rest api", "restful", "api development", "restful apis"] },
  { name: "GraphQL", category: "Backend" },
  { name: "Microservices", category: "Backend", aliases: ["microservice"] },
  { name: "WebSockets", category: "Backend", aliases: ["socket.io", "websocket"] },
  { name: "C++", category: "Backend", aliases: ["cpp"] },
  { name: "Go", category: "Backend", aliases: ["golang"] },
  // Databases
  { name: "SQL", category: "Databases", aliases: ["mysql", "structured query language"] },
  { name: "PostgreSQL", category: "Databases", aliases: ["postgres", "psql"] },
  { name: "MongoDB", category: "Databases", aliases: ["mongo", "mongoose"] },
  { name: "Redis", category: "Databases" },
  { name: "Firebase", category: "Databases", aliases: ["firestore"] },
  { name: "Prisma", category: "Databases", aliases: ["prisma orm"] },
  { name: "Drizzle ORM", category: "Databases", aliases: ["drizzle"] },
  // Data & AI
  { name: "Pandas", category: "Data & AI" },
  { name: "NumPy", category: "Data & AI", aliases: ["numpy"] },
  { name: "scikit-learn", category: "Data & AI", aliases: ["sklearn", "scikit learn"] },
  { name: "TensorFlow", category: "Data & AI" },
  { name: "PyTorch", category: "Data & AI", aliases: ["torch"] },
  { name: "Machine Learning", category: "Data & AI", aliases: ["ml"] },
  { name: "Deep Learning", category: "Data & AI", aliases: ["neural networks"] },
  { name: "NLP", category: "Data & AI", aliases: ["natural language processing"] },
  { name: "Data Analysis", category: "Data & AI", aliases: ["analytics", "data analytics"] },
  { name: "Data Visualization", category: "Data & AI", aliases: ["data viz"] },
  { name: "Power BI", category: "Data & AI", aliases: ["powerbi"] },
  { name: "Tableau", category: "Data & AI" },
  { name: "Excel", category: "Data & AI", aliases: ["microsoft excel", "advanced excel"] },
  { name: "ETL", category: "Data & AI", aliases: ["data pipelines", "data engineering"] },
  // DevOps, Cloud & Tools
  { name: "AWS", category: "DevOps & Cloud", aliases: ["amazon web services"] },
  { name: "Azure", category: "DevOps & Cloud", aliases: ["microsoft azure"] },
  { name: "GCP", category: "DevOps & Cloud", aliases: ["google cloud", "google cloud platform"] },
  { name: "Docker", category: "DevOps & Cloud", aliases: ["containerization"] },
  { name: "Kubernetes", category: "DevOps & Cloud", aliases: ["k8s"] },
  { name: "CI/CD", category: "DevOps & Cloud", aliases: ["ci cd", "cicd", "continuous integration", "continuous deployment"] },
  { name: "Linux", category: "DevOps & Cloud", aliases: ["bash", "shell scripting", "ubuntu"] },
  { name: "Git", category: "DevOps & Cloud", aliases: ["github", "gitlab", "version control"] },
  { name: "GitHub Actions", category: "DevOps & Cloud" },
  { name: "Terraform", category: "DevOps & Cloud", aliases: ["infrastructure as code", "iac"] },
  { name: "Nginx", category: "DevOps & Cloud" },
  // Security
  { name: "Network Security", category: "Cybersecurity", aliases: ["firewall", "networking"] },
  { name: "Ethical Hacking", category: "Cybersecurity", aliases: ["penetration testing", "pentesting"] },
  { name: "OWASP", category: "Cybersecurity", aliases: ["owasp top 10", "application security", "appsec"] },
  { name: "SIEM", category: "Cybersecurity", aliases: ["splunk", "qradar", "security monitoring"] },
  { name: "Information Security", category: "Cybersecurity", aliases: ["infosec", "security operations", "soc"] },
  // Design
  { name: "Figma", category: "Design" },
  { name: "UI Design", category: "Design", aliases: ["user interface", "visual design"] },
  { name: "UX Research", category: "Design", aliases: ["user research", "usability testing"] },
  { name: "Prototyping", category: "Design", aliases: ["wireframing", "prototype"] },
  { name: "Design Systems", category: "Design" },
  { name: "Adobe XD", category: "Design", aliases: ["adobe creative suite", "adobe illustrator", "adobe photoshop"] },
  // Marketing
  { name: "SEO", category: "Marketing", aliases: ["search engine optimization", "on-page seo", "off-page seo"] },
  { name: "Google Ads", category: "Marketing", aliases: ["ppc", "paid advertising", "sem"] },
  { name: "Content Marketing", category: "Marketing", aliases: ["content writing", "copywriting", "blogging"] },
  { name: "Social Media Marketing", category: "Marketing", aliases: ["smm", "social media"] },
  { name: "Email Marketing", category: "Marketing" },
  { name: "Google Analytics", category: "Marketing", aliases: ["ga4"] },
  // Business & Finance
  { name: "Financial Analysis", category: "Business & Finance", aliases: ["financial modeling", "finance"] },
  { name: "Accounting", category: "Business & Finance", aliases: ["bookkeeping", "accounts"] },
  { name: "Business Analysis", category: "Business & Finance", aliases: ["business analyst", "ba"] },
  { name: "Project Management", category: "Business & Finance", aliases: ["pm", "project manager"] },
  { name: "Agile", category: "Business & Finance", aliases: ["agile methodology", "scrum"] },
  { name: "SQL Reporting", category: "Business & Finance", aliases: ["reporting", "mis reporting"] },
  { name: "Audit", category: "Business & Finance", aliases: ["auditing", "internal audit"] },
  // QA
  { name: "Manual Testing", category: "QA", aliases: ["qa", "quality assurance", "software testing"] },
  { name: "Automation Testing", category: "QA", aliases: ["test automation", "automated testing"] },
  { name: "Selenium", category: "QA" },
  { name: "Cypress", category: "QA" },
  { name: "Jest", category: "QA", aliases: ["unit testing", "testing"] },
  { name: "Playwright", category: "QA" },
  { name: "Postman", category: "QA", aliases: ["api testing"] },
  // Soft skills
  { name: "Communication", category: "Soft Skills", aliases: ["verbal communication", "written communication"] },
  { name: "Teamwork", category: "Soft Skills", aliases: ["collaboration", "team player"] },
  { name: "Problem Solving", category: "Soft Skills", aliases: ["analytical thinking", "critical thinking"] },
  { name: "Leadership", category: "Soft Skills" },
  { name: "Time Management", category: "Soft Skills" },
  { name: "English Proficiency", category: "Soft Skills", aliases: ["english", "english communication"] },
  { name: "Urdu", category: "Soft Skills" },
  // Other
  { name: "WordPress", category: "Other", aliases: ["elementor", "woocommerce"] },
  { name: "Shopify", category: "Other" },
  { name: "Customer Support", category: "Other", aliases: ["customer service", "support"] },
  { name: "Sales", category: "Other", aliases: ["business development", "bd", "b2b sales"] },
  { name: "Recruitment", category: "Other", aliases: ["hr", "talent acquisition", "human resources"] },
];

/** Lower-cases and strips punctuation/spacing so aliases can be compared reliably. */
export function normalizeSkillKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.+_/\\-]/g, "")
    .replace(/[^a-z0-9#]/g, "")
    .trim();
}

const aliasIndex = new Map<string, string>();
for (const skill of SKILL_TAXONOMY) {
  aliasIndex.set(normalizeSkillKey(skill.name), skill.name);
  for (const alias of skill.aliases ?? []) aliasIndex.set(normalizeSkillKey(alias), skill.name);
}

/** Resolves any spelling/alias to its canonical skill name, or returns the trimmed original. */
export function canonicalSkill(name: string): string {
  const key = normalizeSkillKey(name);
  return aliasIndex.get(key) ?? name.trim();
}

export function findTaxonomySkill(name: string): TaxonomySkill | undefined {
  const canonical = canonicalSkill(name);
  return SKILL_TAXONOMY.find((s) => s.name === canonical);
}

export const SKILL_CATEGORIES = Array.from(new Set(SKILL_TAXONOMY.map((s) => s.category)));

/** Suggests skills for a list of tokens (title, category, free text). Used by onboarding and roadmaps. */
export function suggestSkills(input: string, limit = 8): string[] {
  const haystack = input.toLowerCase();
  const scored = SKILL_TAXONOMY.map((skill) => {
    const names = [skill.name, ...(skill.aliases ?? [])];
    let best = 0;
    for (const n of names) {
      const needle = n.toLowerCase();
      if (haystack.includes(needle)) best = Math.max(best, needle.length);
    }
    return { skill, best };
  })
    .filter((s) => s.best > 0)
    .sort((a, b) => b.best - a.best)
    .slice(0, limit);
  return scored.map((s) => s.skill.name);
}
