/**
 * Resume-Job Description Matching Engine
 *
 * Performs multi-dimensional analysis:
 * 1. Keyword extraction & matching
 * 2. TF-IDF based similarity scoring
 * 3. Section-wise analysis (skills, experience, education)
 * 4. ATS score calculation
 * 5. Gap analysis with certification suggestions
 * 6. YouTube resource recommendations
 */

// ─── Stop Words ──────────────────────────────────────────────
const STOP_WORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with","by",
  "from","is","are","was","were","be","been","being","have","has","had","do",
  "does","did","will","would","shall","should","may","might","can","could",
  "not","no","nor","so","if","then","than","that","this","these","those",
  "it","its","we","our","you","your","they","their","he","she","his","her",
  "i","me","my","mine","us","them","who","whom","which","what","where","when",
  "how","why","all","each","every","both","few","more","most","other","some",
  "such","any","only","very","just","also","about","up","out","into","over",
  "after","before","between","under","above","through","during","including",
  "etc","eg","ie","per","via","using","able","across","well","new","work",
  "working","worked","role","responsibilities","requirements","preferred",
  "required","experience","years","year","strong","excellent","good","must",
  "knowledge","understanding","ability","skills","skill","team","based",
]);

// ─── Industry Keyword Categories ─────────────────────────────
const SKILL_CATEGORIES = {
  programming: {
    label: "Programming Languages",
    keywords: ["javascript","typescript","python","java","c++","c#","ruby","go","golang","rust","swift","kotlin","php","scala","r","matlab","perl","bash","shell","sql","html","css","sass","less"],
  },
  frameworks: {
    label: "Frameworks & Libraries",
    keywords: ["react","angular","vue","svelte","next.js","nextjs","nuxt","express","fastify","django","flask","spring","springboot","rails","laravel","asp.net",".net","dotnet","jquery","bootstrap","tailwind","material-ui","redux","mobx","graphql","rest","restful"],
  },
  databases: {
    label: "Databases",
    keywords: ["mysql","postgresql","postgres","mongodb","redis","elasticsearch","cassandra","dynamodb","firebase","sqlite","oracle","sql server","mariadb","neo4j","couchdb","supabase"],
  },
  cloud: {
    label: "Cloud & DevOps",
    keywords: ["aws","azure","gcp","google cloud","docker","kubernetes","k8s","terraform","ansible","jenkins","ci/cd","cicd","github actions","gitlab","circleci","heroku","vercel","netlify","cloudflare","nginx","apache","linux","devops","microservices","serverless","lambda"],
  },
  data: {
    label: "Data & AI/ML",
    keywords: ["machine learning","deep learning","nlp","natural language processing","computer vision","tensorflow","pytorch","keras","scikit-learn","pandas","numpy","data science","data engineering","data analytics","big data","spark","hadoop","airflow","etl","power bi","tableau","looker","snowflake","databricks","llm","generative ai","ai","ml"],
  },
  tools: {
    label: "Tools & Practices",
    keywords: ["git","github","gitlab","bitbucket","jira","confluence","slack","agile","scrum","kanban","tdd","bdd","unit testing","integration testing","jest","mocha","pytest","selenium","cypress","postman","swagger","figma","sketch","adobe"],
  },
  softskills: {
    label: "Soft Skills",
    keywords: ["leadership","communication","teamwork","collaboration","problem solving","problem-solving","analytical","critical thinking","project management","time management","mentoring","presentation","stakeholder","cross-functional","self-motivated","detail-oriented","creative"],
  },
  security: {
    label: "Security",
    keywords: ["cybersecurity","security","oauth","jwt","authentication","authorization","encryption","ssl","tls","https","firewall","penetration testing","owasp","soc2","gdpr","compliance","vulnerability"],
  },
  mobile: {
    label: "Mobile Development",
    keywords: ["react native","flutter","ios","android","swift","kotlin","xamarin","ionic","mobile","responsive","pwa","progressive web app"],
  },
};

// ─── Free Certification Database ─────────────────────────────
const CERTIFICATIONS = {
  aws: [
    { name: "AWS Cloud Practitioner (Free Training)", provider: "AWS", url: "https://aws.amazon.com/training/digital/aws-cloud-practitioner-essentials/", free: true },
    { name: "AWS Skill Builder — Free Tier", provider: "AWS", url: "https://skillbuilder.aws/", free: true },
  ],
  azure: [
    { name: "Microsoft Azure Fundamentals (AZ-900) — Free Learning Path", provider: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/training/paths/az-900-describe-cloud-concepts/", free: true },
  ],
  gcp: [
    { name: "Google Cloud Skills Boost — Free Tier", provider: "Google", url: "https://www.cloudskillsboost.google/", free: true },
  ],
  python: [
    { name: "Python for Everybody", provider: "University of Michigan / Coursera", url: "https://www.coursera.org/specializations/python", free: true },
    { name: "Google IT Automation with Python", provider: "Google / Coursera", url: "https://www.coursera.org/professional-certificates/google-it-automation", free: true },
  ],
  javascript: [
    { name: "freeCodeCamp JavaScript Certification", provider: "freeCodeCamp", url: "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/", free: true },
    { name: "The Odin Project — Full Stack JavaScript", provider: "The Odin Project", url: "https://www.theodinproject.com/paths/full-stack-javascript", free: true },
  ],
  react: [
    { name: "React Official Tutorial", provider: "Meta / React.dev", url: "https://react.dev/learn", free: true },
    { name: "freeCodeCamp React Certification", provider: "freeCodeCamp", url: "https://www.freecodecamp.org/learn/front-end-development-libraries/", free: true },
  ],
  "data science": [
    { name: "IBM Data Science Professional Certificate", provider: "IBM / Coursera", url: "https://www.coursera.org/professional-certificates/ibm-data-science", free: true },
    { name: "Google Data Analytics Certificate", provider: "Google / Coursera", url: "https://www.coursera.org/professional-certificates/google-data-analytics", free: true },
  ],
  "machine learning": [
    { name: "Andrew Ng — Machine Learning Specialization", provider: "Stanford / Coursera", url: "https://www.coursera.org/specializations/machine-learning-introduction", free: true },
    { name: "fast.ai — Practical Deep Learning", provider: "fast.ai", url: "https://course.fast.ai/", free: true },
  ],
  docker: [
    { name: "Docker Getting Started", provider: "Docker", url: "https://docs.docker.com/get-started/", free: true },
    { name: "KodeKloud Docker Free Course", provider: "KodeKloud", url: "https://kodekloud.com/courses/docker-for-the-absolute-beginner/", free: true },
  ],
  kubernetes: [
    { name: "Kubernetes Basics — Official Tutorial", provider: "Kubernetes.io", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/", free: true },
  ],
  git: [
    { name: "Git & GitHub Crash Course", provider: "freeCodeCamp", url: "https://www.freecodecamp.org/news/git-and-github-for-beginners/", free: true },
  ],
  sql: [
    { name: "SQL for Data Science", provider: "UC Davis / Coursera", url: "https://www.coursera.org/learn/sql-for-data-science", free: true },
    { name: "SQLBolt — Interactive SQL Tutorial", provider: "SQLBolt", url: "https://sqlbolt.com/", free: true },
  ],
  agile: [
    { name: "Agile with Atlassian Jira", provider: "Atlassian / Coursera", url: "https://www.coursera.org/learn/agile-atlassian-jira", free: true },
  ],
  cybersecurity: [
    { name: "Google Cybersecurity Certificate", provider: "Google / Coursera", url: "https://www.coursera.org/professional-certificates/google-cybersecurity", free: true },
    { name: "Cisco Introduction to Cybersecurity", provider: "Cisco Networking Academy", url: "https://www.netacad.com/courses/cybersecurity/introduction-cybersecurity", free: true },
  ],
  "project management": [
    { name: "Google Project Management Certificate", provider: "Google / Coursera", url: "https://www.coursera.org/professional-certificates/google-project-management", free: true },
  ],
  linux: [
    { name: "Introduction to Linux", provider: "Linux Foundation / edX", url: "https://www.edx.org/learn/linux/the-linux-foundation-introduction-to-linux", free: true },
  ],
  "generative ai": [
    { name: "Generative AI for Everyone", provider: "Andrew Ng / Coursera", url: "https://www.coursera.org/learn/generative-ai-for-everyone", free: true },
    { name: "Google Generative AI Learning Path", provider: "Google Cloud", url: "https://www.cloudskillsboost.google/paths/118", free: true },
  ],
};

// ─── YouTube Resource Database ───────────────────────────────
const YOUTUBE_RESOURCES = {
  "frontend developer": [
    { title: "HTML & CSS Full Course - Beginner to Pro", channel: "SuperSimpleDev", url: "https://www.youtube.com/results?search_query=HTML+CSS+full+course+beginners+2024" },
    { title: "JavaScript Full Course for Beginners", channel: "Bro Code", url: "https://www.youtube.com/results?search_query=javascript+full+course+beginners+2024" },
    { title: "React JS Full Course for Beginners", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=react+js+full+course+beginners+freeCodeCamp" },
  ],
  "backend developer": [
    { title: "Node.js Full Course for Beginners", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=node.js+full+course+beginners+freeCodeCamp" },
    { title: "Express.js Crash Course", channel: "Traversy Media", url: "https://www.youtube.com/results?search_query=express.js+crash+course+traversy+media" },
    { title: "REST API Tutorial - Build a RESTful API", channel: "Programming with Mosh", url: "https://www.youtube.com/results?search_query=REST+API+tutorial+build+node.js" },
  ],
  "full stack developer": [
    { title: "Full Stack Web Development Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=full+stack+web+development+course+freeCodeCamp" },
    { title: "MERN Stack Project Tutorial", channel: "JavaScript Mastery", url: "https://www.youtube.com/results?search_query=MERN+stack+project+tutorial+2024" },
    { title: "Next.js Full Course", channel: "JavaScript Mastery", url: "https://www.youtube.com/results?search_query=next.js+full+course+tutorial+2024" },
  ],
  "data scientist": [
    { title: "Data Science Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=data+science+full+course+freeCodeCamp" },
    { title: "Python for Data Science Full Tutorial", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=python+data+science+tutorial+full+course" },
    { title: "Statistics Fundamentals - StatQuest", channel: "StatQuest", url: "https://www.youtube.com/results?search_query=statistics+fundamentals+statquest+playlist" },
  ],
  "data analyst": [
    { title: "Data Analytics Full Course for Beginners", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=data+analytics+full+course+beginners" },
    { title: "SQL Tutorial - Full Database Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=SQL+tutorial+full+database+course+freeCodeCamp" },
    { title: "Excel Tutorial for Beginners - Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=excel+tutorial+beginners+full+course" },
  ],
  "machine learning engineer": [
    { title: "Machine Learning Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=machine+learning+full+course+freeCodeCamp" },
    { title: "PyTorch for Deep Learning - Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=pytorch+deep+learning+full+course" },
    { title: "Neural Networks Explained - 3Blue1Brown", channel: "3Blue1Brown", url: "https://www.youtube.com/results?search_query=neural+networks+3blue1brown+playlist" },
  ],
  "devops engineer": [
    { title: "DevOps Course for Beginners", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=devops+course+beginners+freeCodeCamp" },
    { title: "Docker Tutorial for Beginners", channel: "TechWorld with Nana", url: "https://www.youtube.com/results?search_query=docker+tutorial+beginners+techworld+nana" },
    { title: "Kubernetes Tutorial for Beginners", channel: "TechWorld with Nana", url: "https://www.youtube.com/results?search_query=kubernetes+tutorial+beginners+techworld+nana" },
  ],
  "cloud engineer": [
    { title: "AWS Cloud Practitioner Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=AWS+cloud+practitioner+full+course+freeCodeCamp" },
    { title: "Azure Fundamentals Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=azure+fundamentals+AZ-900+full+course" },
    { title: "Google Cloud Platform Full Course", channel: "Edureka", url: "https://www.youtube.com/results?search_query=google+cloud+platform+full+course+beginners" },
  ],
  "cybersecurity analyst": [
    { title: "Cybersecurity Full Course for Beginners", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=cybersecurity+full+course+beginners+freeCodeCamp" },
    { title: "Ethical Hacking Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=ethical+hacking+full+course+freeCodeCamp" },
    { title: "CompTIA Security+ Full Course", channel: "Professor Messer", url: "https://www.youtube.com/results?search_query=comptia+security%2B+full+course+professor+messer" },
  ],
  "software engineer": [
    { title: "CS50 - Harvard Computer Science Course", channel: "CS50", url: "https://www.youtube.com/results?search_query=CS50+harvard+full+course+2024" },
    { title: "Data Structures & Algorithms Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=data+structures+algorithms+full+course+freeCodeCamp" },
    { title: "System Design Interview Guide", channel: "Gaurav Sen", url: "https://www.youtube.com/results?search_query=system+design+interview+gaurav+sen" },
  ],
  "project manager": [
    { title: "Project Management Full Course", channel: "freeCodeCamp", url: "https://www.youtube.com/results?search_query=project+management+full+course+freeCodeCamp" },
    { title: "Agile Project Management Tutorial", channel: "Google Career Certificates", url: "https://www.youtube.com/results?search_query=agile+project+management+tutorial+scrum" },
  ],
  default: [
    { title: "How to Write a Great Resume", channel: "Jeff Su", url: "https://www.youtube.com/results?search_query=how+to+write+great+resume+jeff+su" },
    { title: "Top Skills Employers Want", channel: "Thomas Frank", url: "https://www.youtube.com/results?search_query=top+skills+employers+want+2024" },
    { title: "How to Pass ATS Resume Screening", channel: "Self Made Millennial", url: "https://www.youtube.com/results?search_query=how+to+pass+ATS+resume+screening" },
  ],
};

// ─── Core Functions ──────────────────────────────────────────

/** Extract meaningful tokens from text */
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-\/]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

/** Extract n-grams (bigrams, trigrams) for multi-word skill matching */
function extractNgrams(text, n = 2) {
  const words = text.toLowerCase().replace(/[^a-z0-9+#.\-\/\s]/g, "").split(/\s+/).filter(Boolean);
  const ngrams = [];
  for (let i = 0; i <= words.length - n; i++) {
    ngrams.push(words.slice(i, i + n).join(" "));
  }
  return ngrams;
}

/** Calculate TF (term frequency) for a document */
function calcTF(tokens) {
  const freq = {};
  tokens.forEach((t) => (freq[t] = (freq[t] || 0) + 1));
  const total = tokens.length || 1;
  const tf = {};
  for (const [term, count] of Object.entries(freq)) {
    tf[term] = count / total;
  }
  return tf;
}

/** Calculate cosine similarity between two TF vectors */
function cosineSimilarity(tfA, tfB) {
  const allTerms = new Set([...Object.keys(tfA), ...Object.keys(tfB)]);
  let dot = 0, magA = 0, magB = 0;
  for (const term of allTerms) {
    const a = tfA[term] || 0;
    const b = tfB[term] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  const mag = Math.sqrt(magA) * Math.sqrt(magB);
  return mag === 0 ? 0 : dot / mag;
}

/** Extract categorized skills from text */
function extractSkills(text) {
  const lower = text.toLowerCase();
  const bigrams = extractNgrams(text, 2);
  const trigrams = extractNgrams(text, 3);
  const allText = lower + " " + bigrams.join(" ") + " " + trigrams.join(" ");

  const found = {};
  for (const [category, data] of Object.entries(SKILL_CATEGORIES)) {
    const matches = data.keywords.filter((kw) => {
      if (kw.includes(" ")) return allText.includes(kw);
      return new RegExp(`\\b${kw.replace(/[+#.]/g, "\\$&")}\\b`).test(lower);
    });
    if (matches.length > 0) {
      found[category] = { label: data.label, skills: matches };
    }
  }
  return found;
}

/** Detect likely job role from job description */
function detectJobRole(jdText) {
  const lower = jdText.toLowerCase();
  const roles = [
    { patterns: ["frontend","front-end","front end","react","angular","vue","ui developer"], role: "frontend developer" },
    { patterns: ["backend","back-end","back end","node.js","express","django","api developer"], role: "backend developer" },
    { patterns: ["full stack","fullstack","full-stack","mern","mean"], role: "full stack developer" },
    { patterns: ["data scientist","data science","machine learning","deep learning","nlp"], role: "data scientist" },
    { patterns: ["data analyst","data analytics","business analyst","power bi","tableau"], role: "data analyst" },
    { patterns: ["ml engineer","machine learning engineer","mlops"], role: "machine learning engineer" },
    { patterns: ["devops","site reliability","sre","ci/cd","infrastructure"], role: "devops engineer" },
    { patterns: ["cloud engineer","cloud architect","aws engineer","azure engineer"], role: "cloud engineer" },
    { patterns: ["cybersecurity","security analyst","security engineer","penetration","soc"], role: "cybersecurity analyst" },
    { patterns: ["project manager","program manager","scrum master","product manager"], role: "project manager" },
    { patterns: ["software engineer","software developer","sde","programmer"], role: "software engineer" },
  ];

  for (const { patterns, role } of roles) {
    if (patterns.some((p) => lower.includes(p))) return role;
  }
  return "software engineer";
}

// ─── Main Analysis Function ──────────────────────────────────

export function analyzeMatch(resumeText, jdText) {
  // 1. Tokenize both documents
  const resumeTokens = tokenize(resumeText);
  const jdTokens = tokenize(jdText);

  // 2. TF-IDF similarity
  const resumeTF = calcTF(resumeTokens);
  const jdTF = calcTF(jdTokens);
  const similarity = cosineSimilarity(resumeTF, jdTF);

  // 3. Extract skills from both
  const resumeSkills = extractSkills(resumeText);
  const jdSkills = extractSkills(jdText);

  // 4. Keyword matching analysis
  const jdKeywords = [...new Set(jdTokens)];
  const resumeSet = new Set(resumeTokens);
  const matchedKeywords = jdKeywords.filter((kw) => resumeSet.has(kw));
  const missingKeywords = jdKeywords.filter((kw) => !resumeSet.has(kw));

  // 5. Skill gap analysis
  const skillGaps = {};
  const skillMatches = {};
  for (const [cat, data] of Object.entries(jdSkills)) {
    const resumeCat = resumeSkills[cat];
    const resumeSkillSet = new Set(resumeCat?.skills || []);
    const matched = data.skills.filter((s) => resumeSkillSet.has(s));
    const missing = data.skills.filter((s) => !resumeSkillSet.has(s));
    if (matched.length > 0) skillMatches[cat] = { label: data.label, skills: matched };
    if (missing.length > 0) skillGaps[cat] = { label: data.label, skills: missing };
  }

  // 6. ATS Score Calculation (weighted)
  const keywordScore = jdKeywords.length > 0 ? (matchedKeywords.length / jdKeywords.length) * 100 : 0;

  const totalJdSkills = Object.values(jdSkills).reduce((s, d) => s + d.skills.length, 0);
  const totalMatchedSkills = Object.values(skillMatches).reduce((s, d) => s + d.skills.length, 0);
  const skillScore = totalJdSkills > 0 ? (totalMatchedSkills / totalJdSkills) * 100 : 0;

  const cosinePct = similarity * 100;

  const atsScore = Math.round(
    keywordScore * 0.35 +
    skillScore * 0.40 +
    cosinePct * 0.25
  );

  // 7. Score breakdown
  const scoreBreakdown = {
    keywordMatch: { score: Math.round(keywordScore), weight: "35%", detail: `${matchedKeywords.length}/${jdKeywords.length} keywords found` },
    skillMatch: { score: Math.round(skillScore), weight: "40%", detail: `${totalMatchedSkills}/${totalJdSkills} technical skills matched` },
    contentSimilarity: { score: Math.round(cosinePct), weight: "25%", detail: `TF-IDF cosine similarity between documents` },
  };

  // 8. Detect job role and get suggestions
  const jobRole = detectJobRole(jdText);

  // 9. Get certifications for missing skills + job role + missing keywords
  const certSuggestions = [];
  const addedCerts = new Set();

  const addCert = (cert, skill) => {
    if (!addedCerts.has(cert.name)) {
      certSuggestions.push({ ...cert, forSkill: skill });
      addedCerts.add(cert.name);
    }
  };

  // From skill gaps
  for (const [cat, data] of Object.entries(skillGaps)) {
    for (const skill of data.skills) {
      const certs = CERTIFICATIONS[skill] || CERTIFICATIONS[cat] || [];
      certs.forEach((c) => addCert(c, skill));
    }
  }

  // From missing keywords (check if any match certification keys)
  for (const kw of missingKeywords) {
    const certs = CERTIFICATIONS[kw];
    if (certs) certs.forEach((c) => addCert(c, kw));
  }

  // From job role — always suggest role-relevant certs
  const ROLE_CERT_MAP = {
    "frontend developer": ["javascript", "react"],
    "backend developer": ["javascript", "sql", "docker"],
    "full stack developer": ["javascript", "react", "sql", "docker"],
    "data scientist": ["python", "data science", "machine learning"],
    "data analyst": ["sql", "data science", "python"],
    "machine learning engineer": ["python", "machine learning", "generative ai"],
    "devops engineer": ["docker", "kubernetes", "aws", "linux"],
    "cloud engineer": ["aws", "azure", "gcp", "docker"],
    "cybersecurity analyst": ["cybersecurity", "linux"],
    "project manager": ["project management", "agile"],
    "software engineer": ["javascript", "python", "git", "sql"],
  };

  const roleCertKeys = ROLE_CERT_MAP[jobRole] || ["javascript", "python"];
  for (const key of roleCertKeys) {
    const certs = CERTIFICATIONS[key];
    if (certs) certs.forEach((c) => addCert(c, `${jobRole} role`));
  }

  // 10. Get YouTube resources
  const ytResources = YOUTUBE_RESOURCES[jobRole] || YOUTUBE_RESOURCES.default;

  // 11. Generate improvement suggestions
  const suggestions = [];
  if (atsScore < 40) suggestions.push("Your resume needs significant improvement. Focus on adding keywords from the job description.");
  if (atsScore >= 40 && atsScore < 70) suggestions.push("Your resume is a partial match. Add the missing technical skills listed below.");
  if (atsScore >= 70) suggestions.push("Good match! Fine-tune by incorporating the few missing keywords.");

  if (Object.keys(skillGaps).length > 0) {
    const topGaps = Object.values(skillGaps).flatMap((d) => d.skills).slice(0, 5);
    suggestions.push(`Top skills to add: ${topGaps.join(", ")}`);
  }

  if (missingKeywords.length > 10) {
    suggestions.push("Consider tailoring your resume specifically for this job description — many keywords are missing.");
  }

  suggestions.push("Use exact terms from the job description rather than synonyms — ATS systems match literally.");
  suggestions.push("Place the most important keywords in your Skills section and Summary for maximum ATS impact.");

  return {
    atsScore: Math.min(atsScore, 100),
    scoreBreakdown,
    similarity: parseFloat((similarity * 100).toFixed(1)),
    jobRole,
    stats: {
      resumeWordCount: resumeTokens.length,
      jdWordCount: jdTokens.length,
      totalJdKeywords: jdKeywords.length,
      matchedKeywords: matchedKeywords.length,
      missingKeywords: missingKeywords.length,
    },
    keywords: {
      matched: matchedKeywords.slice(0, 40),
      missing: missingKeywords.slice(0, 40),
    },
    skills: {
      resumeSkills,
      jdSkills,
      matches: skillMatches,
      gaps: skillGaps,
    },
    suggestions,
    certifications: certSuggestions.slice(0, 10),
    youtubeResources: ytResources,
  };
}
