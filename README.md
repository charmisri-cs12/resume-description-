# Resume — Job Description Matcher

> **ATS Score Analyzer with Keyword Analysis, Skill Gap Detection, Free Certifications, and YouTube Resources**

A full-stack Node.js web application that compares a candidate's resume with a job description and evaluates their compatibility using keyword matching, TF-IDF similarity, and categorized skill analysis.

---

## Live Demo

```bash
cd resume-job-matcher
npm install
node server.js
# Open http://localhost:4000
```

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [What This Project Does](#what-this-project-does)
- [Features](#features)
- [How the Comparison Works](#how-the-comparison-works)
- [ATS Score Calculation](#ats-score-calculation)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [6 Tabs Explained](#6-tabs-explained)
- [Skill Categories Covered](#skill-categories-covered)
- [Free Certifications Database](#free-certifications-database)
- [YouTube Resources Database](#youtube-resources-database)
- [Getting Started](#getting-started)
- [API Endpoints](#api-endpoints)
- [Screenshots Flow](#screenshots-flow)

---

## Problem Statement

> Build a system that compares a candidate's resume with a job description and evaluates their similarity by analyzing keywords and relevant terms.

---

## What This Project Does

When a candidate applies for a job, most companies use **ATS (Applicant Tracking Systems)** to automatically filter resumes before a human ever sees them. ATS software scans resumes for **keywords, skills, and relevant terms** from the job description.

This project **simulates that ATS process** and gives candidates:
1. An **ATS compatibility score** (0-100%)
2. A **detailed breakdown** of why they scored what they did
3. **Exactly which keywords** are matched and missing
4. A **skill gap analysis** showing which technical skills to add
5. **Free certification recommendations** to bridge those gaps
6. **YouTube learning resources** curated for the detected job role

---

## Features

### Input Methods
- **File Upload** — Drag & drop or browse to upload PDF, DOCX, or TXT resume files
- **Text Paste** — Directly paste resume text into the textarea
- **Job Description** — Paste any job description to compare against

### Analysis & Scoring
- **ATS Score** (0-100%) with animated circular gauge
- **3-component weighted score**: Keyword Match (35%) + Skill Match (40%) + Content Similarity (25%)
- **Color-coded ratings**: Red (< 30%) / Orange (< 50%) / Green (< 75%) / Purple (75%+)

### 6 Analysis Tabs
1. **Analysis** — Step-by-step explanation of how the comparison works
2. **Keywords** — Green matched keywords + Red missing keywords
3. **Skills** — Categorized skill comparison (matched / missing / extra)
4. **Suggestions** — Actionable tips to improve your resume
5. **Certifications** — Free courses mapped to your skill gaps + job role
6. **YouTube** — Curated video resources for the detected job role

---

## How the Comparison Works

The matching engine performs a **5-step analysis pipeline**:

### Step 1: Text Tokenization
```
Resume Text → lowercase → remove punctuation → split into words → remove stop words
Job Description → same process

"We are looking for a React developer with 3 years experience"
→ ["react", "developer", "3", "experience"]
```
Stop words like "we", "are", "looking", "for", "a", "with" are removed because they don't carry meaning for matching.

### Step 2: Keyword Extraction & Matching
```
JD Keywords: ["react", "developer", "typescript", "docker", "aws", "git", "cicd"]
Resume Keywords: ["react", "javascript", "node.js", "git", "python", "sql"]

Matched: ["react", "git"]           → 2 matches
Missing: ["typescript", "docker", "aws", "cicd"] → 4 gaps
```
Every unique keyword from the JD is checked against the resume. The **keyword match ratio** becomes one component of the score.

### Step 3: Skill Categorization with N-gram Matching
```
Skills are categorized into 9 groups:
- Programming Languages: javascript, python, java, c++, ...
- Frameworks: react, angular, vue, django, express, ...
- Databases: mysql, postgresql, mongodb, redis, ...
- Cloud & DevOps: aws, docker, kubernetes, terraform, ...
- Data & AI/ML: machine learning, deep learning, tensorflow, ...
- Tools & Practices: git, jira, agile, scrum, jest, ...
- Soft Skills: leadership, communication, teamwork, ...
- Security: oauth, jwt, encryption, owasp, ...
- Mobile: react native, flutter, ios, android, ...
```
**N-gram matching** (bigrams + trigrams) catches multi-word skills like "machine learning", "react native", "natural language processing" that single-word matching would miss.

### Step 4: TF-IDF Cosine Similarity
```
TF(word, document) = count(word) / total_words_in_document

Resume TF vector: [0.05, 0.02, 0.08, ...]
JD TF vector:     [0.03, 0.06, 0.04, ...]

Cosine Similarity = (A · B) / (|A| × |B|)
```
This measures how **semantically similar** the two documents are in vector space. Two documents about the same topic will have high cosine similarity even if they don't use the exact same words.

### Step 5: ATS Score Calculation
```
ATS Score = Keyword Match (35%) + Skill Match (40%) + Content Similarity (25%)

Example:
  Keyword Match:      31% (5/16 keywords found)    × 0.35 = 10.85
  Skill Match:        60% (6/10 skills matched)     × 0.40 = 24.00
  Content Similarity:  8% (low document overlap)     × 0.25 =  2.00
  ─────────────────────────────────────────────────────────
  ATS Score:          37% (Partial Match)
```

---

## ATS Score Calculation

| Component | Weight | What It Measures |
|-----------|--------|-----------------|
| **Keyword Match** | 35% | Percentage of JD keywords found in resume |
| **Skill Match** | 40% | Percentage of categorized technical skills matched |
| **Content Similarity** | 25% | TF-IDF cosine similarity between the two documents |

### Score Ratings

| Score Range | Label | Color | Meaning |
|-------------|-------|-------|---------|
| 0 - 29% | Low Match | Red | Resume needs significant improvement |
| 30 - 49% | Partial Match | Orange | Some keywords present, many gaps |
| 50 - 74% | Good Match | Green | Strong match, minor improvements needed |
| 75 - 100% | Excellent Match | Purple | Highly compatible with the job |

---

## Architecture

```
┌──────────────────────────────────────────┐
│              Browser (Frontend)           │
│                                          │
│  ┌─────────┐  ┌────────┐  ┌──────────┐  │
│  │ File    │  │ Text   │  │ Job Desc │  │
│  │ Upload  │  │ Paste  │  │ Input    │  │
│  └────┬────┘  └───┬────┘  └────┬─────┘  │
│       └───────────┼────────────┘         │
│                   │                      │
│            POST /api/analyze             │
│                   │                      │
│  ┌────────────────┴───────────────────┐  │
│  │         Results Dashboard          │  │
│  │  Score │ Keywords │ Skills │ Certs │  │
│  └────────────────────────────────────┘  │
└──────────────────┬───────────────────────┘
                   │
┌──────────────────┴───────────────────────┐
│              Server (Node.js)             │
│                                          │
│  ┌────────────┐  ┌────────────────────┐  │
│  │ /api/upload│  │ /api/analyze       │  │
│  │ PDF parser │  │                    │  │
│  │ DOCX parse │  │  ┌──────────────┐  │  │
│  │ TXT read   │  │  │ Matching     │  │  │
│  └────────────┘  │  │ Engine       │  │  │
│                  │  │              │  │  │
│                  │  │ 1.Tokenize   │  │  │
│                  │  │ 2.Keywords   │  │  │
│                  │  │ 3.Skills     │  │  │
│                  │  │ 4.TF-IDF     │  │  │
│                  │  │ 5.ATS Score  │  │  │
│                  │  │ 6.Certs      │  │  │
│                  │  │ 7.YouTube    │  │  │
│                  │  └──────────────┘  │  │
│                  └────────────────────┘  │
└──────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Backend** | Node.js (native HTTP server, zero frameworks) |
| **PDF Parsing** | pdf-parse v1.1.1 |
| **Styling** | Custom CSS with CSS Variables, dark theme |
| **No dependencies** other than pdf-parse |

---

## Project Structure

```
resume-job-matcher/
├── server.js              # HTTP server + file upload API + static file serving
├── engine.js              # Core matching engine (tokenizer, TF-IDF, skills, certs, YouTube)
├── package.json           # Project config
├── public/
│   ├── index.html         # Main page with all 6 tabs
│   ├── style.css          # Full dark theme styling
│   └── app.js             # Frontend logic (file upload, API calls, rendering)
└── node_modules/
    └── pdf-parse/         # PDF text extraction
```

### File Descriptions

| File | Lines | Purpose |
|------|-------|---------|
| `engine.js` | ~400 | The brain — tokenization, keyword extraction, TF-IDF, skill categorization, ATS scoring, certification database, YouTube database |
| `server.js` | ~175 | HTTP server with 3 endpoints: file upload, analysis API, static files. Handles PDF/DOCX/TXT parsing |
| `public/index.html` | ~130 | Page structure with input section, score display, 6 tabbed content areas |
| `public/style.css` | ~250 | Complete dark theme with animated score ring, responsive grid, card layouts |
| `public/app.js` | ~350 | File drag/drop handling, API communication, dynamic DOM rendering for all 6 tabs |

---

## 6 Tabs Explained

### Tab 1: Analysis
Shows the **5-step pipeline** as visual cards:
1. Text Tokenization — how many words extracted from each document
2. Keyword Extraction — total JD keywords and how many matched
3. Skill Categorization — how skills are grouped and matched via n-grams
4. TF-IDF Similarity — cosine similarity score between documents
5. ATS Score Calculation — weighted formula breakdown

Also shows a **stats grid** with: resume word count, JD word count, total JD keywords, keywords found, keywords missing, cosine similarity percentage.

### Tab 2: Keywords
Two-column display:
- **Left (Green)**: All matched keywords with count
- **Right (Red)**: All missing keywords with count

Each keyword is shown as a colored tag/chip for easy scanning.

### Tab 3: Skills
Grouped by category (Programming, Frameworks, Cloud, etc.). Each category shows:
- **Matched (green pills)** — skills in both resume and JD
- **Missing (red pills)** — skills in JD but not resume
- **Extra (purple pills)** — skills in resume but not required by JD

### Tab 4: Suggestions
Actionable improvement tips based on your score:
- Score-specific advice (low/medium/high)
- Top 5 skills to add
- ATS optimization tips (use exact terms, keyword placement)

### Tab 5: Certifications
Free certification recommendations sourced from:
- **Skill gaps** — certs for specific missing skills
- **Missing keywords** — if a keyword matches a cert topic
- **Job role** — always includes role-relevant certs

Each cert shows: name, provider, "FREE" badge, and an **"Enroll"** button linking to the course.

**Certification providers include:** AWS, Google, Microsoft Learn, Coursera, freeCodeCamp, The Odin Project, fast.ai, Cisco, Linux Foundation, edX, KodeKloud, SQLBolt

### Tab 6: YouTube
Curated video courses based on the **detected job role**:
- Frontend Developer → HTML/CSS, JavaScript, React courses
- Backend Developer → Node.js, Express, REST API courses
- Data Scientist → Python, Data Science, Statistics courses
- DevOps Engineer → Docker, Kubernetes, CI/CD courses
- (and 7 more roles)

Each video shows: title, channel name, and a **"Watch"** button.

---

## Skill Categories Covered

| Category | Example Skills |
|----------|---------------|
| Programming Languages | JavaScript, Python, Java, C++, Go, Rust, TypeScript, SQL, R |
| Frameworks & Libraries | React, Angular, Vue, Django, Express, Spring, Next.js, Redux |
| Databases | MySQL, PostgreSQL, MongoDB, Redis, Elasticsearch, DynamoDB |
| Cloud & DevOps | AWS, Azure, GCP, Docker, Kubernetes, Terraform, CI/CD, Jenkins |
| Data & AI/ML | Machine Learning, Deep Learning, TensorFlow, PyTorch, Pandas, NLP |
| Tools & Practices | Git, Jira, Agile, Scrum, Jest, Cypress, Postman, Figma |
| Soft Skills | Leadership, Communication, Problem Solving, Project Management |
| Security | OAuth, JWT, OWASP, Encryption, Penetration Testing, GDPR |
| Mobile | React Native, Flutter, iOS, Android, Swift, Kotlin |

**Total: 150+ skills** across 9 categories, matched using both exact and n-gram matching.

---

## Free Certifications Database

| Topic | Certifications Available |
|-------|------------------------|
| AWS | Cloud Practitioner Essentials, Skill Builder |
| Azure | AZ-900 Learning Path (Microsoft Learn) |
| GCP | Google Cloud Skills Boost |
| Python | Python for Everybody (UMich), Google IT Automation |
| JavaScript | freeCodeCamp JS Certification, The Odin Project |
| React | React.dev Official Tutorial, freeCodeCamp React |
| Data Science | IBM Data Science (Coursera), Google Data Analytics |
| Machine Learning | Andrew Ng ML Specialization, fast.ai |
| Docker | Docker Getting Started, KodeKloud Free Course |
| Kubernetes | Official Kubernetes Tutorial |
| SQL | SQL for Data Science (UC Davis), SQLBolt |
| Git | freeCodeCamp Git & GitHub |
| Agile | Agile with Atlassian Jira |
| Cybersecurity | Google Cybersecurity Cert, Cisco Intro to Cybersecurity |
| Linux | Linux Foundation Intro (edX) |
| Generative AI | Andrew Ng Generative AI, Google Gen AI Learning Path |
| Project Management | Google PM Certificate |

**All certifications are 100% free.**

---

## YouTube Resources Database

| Job Role | Topics Covered |
|----------|---------------|
| Frontend Developer | HTML/CSS, JavaScript, React |
| Backend Developer | Node.js, Express, REST APIs |
| Full Stack Developer | Full Stack Course, MERN Stack, Next.js |
| Data Scientist | Data Science, Python, Statistics |
| Data Analyst | Data Analytics, SQL, Excel |
| ML Engineer | Machine Learning, PyTorch, Neural Networks |
| DevOps Engineer | DevOps, Docker, Kubernetes |
| Cloud Engineer | AWS, Azure, GCP |
| Cybersecurity Analyst | Cybersecurity, Ethical Hacking, CompTIA |
| Software Engineer | CS50, DSA, System Design |
| Project Manager | Project Management, Agile |

**Channels featured:** freeCodeCamp, TechWorld with Nana, 3Blue1Brown, StatQuest, Traversy Media, CS50, Professor Messer, and more.

---

## Getting Started

### Prerequisites
- Node.js v18+

### Installation
```bash
git clone <your-repo-url>
cd resume-job-matcher
npm install
```

### Run
```bash
node server.js
```
Open **http://localhost:4000** in your browser.

### Usage
1. **Upload your resume** (PDF/DOCX/TXT) or paste the text
2. **Paste the job description** in the right panel
3. Click **"Analyze Match"**
4. Review your **ATS score** and explore all 6 tabs
5. Follow the **certification links** and **YouTube resources** to improve

---

## API Endpoints

### POST /api/analyze
Analyze resume against job description.

**Request:**
```json
{
  "resume": "Your resume text here...",
  "jobDescription": "Job description text here..."
}
```

**Response:**
```json
{
  "atsScore": 67,
  "scoreBreakdown": {
    "keywordMatch": { "score": 45, "weight": "35%", "detail": "9/20 keywords found" },
    "skillMatch": { "score": 80, "weight": "40%", "detail": "8/10 technical skills matched" },
    "contentSimilarity": { "score": 52, "weight": "25%", "detail": "TF-IDF cosine similarity" }
  },
  "similarity": 52.3,
  "jobRole": "full stack developer",
  "keywords": { "matched": [...], "missing": [...] },
  "skills": { "matches": {...}, "gaps": {...} },
  "suggestions": [...],
  "certifications": [...],
  "youtubeResources": [...]
}
```

### POST /api/upload
Upload a resume file for text extraction.

**Request:** multipart/form-data with file field "resume"

**Response:**
```json
{
  "text": "Extracted resume text...",
  "filename": "resume.pdf"
}
```

---

## Screenshots Flow

```
1. Landing Page
   ┌──────────────────────────────────┐
   │  📄 Upload Resume  │ 💼 Paste JD │
   │  [Drag & Drop]     │ [Textarea]  │
   │         [🔍 Analyze Match]        │
   └──────────────────────────────────┘

2. ATS Score Display
   ┌──────────────────────────────────┐
   │        ╭───╮                     │
   │        │67%│  ATS Compatibility  │
   │        ╰───╯  Good Match        │
   │                                  │
   │  [45% Keywords] [80% Skills] [52% Similarity]
   └──────────────────────────────────┘

3. Tabbed Analysis
   ┌──────────────────────────────────┐
   │ [Analysis] [Keywords] [Skills]   │
   │ [Suggestions] [Certs] [YouTube]  │
   │                                  │
   │  ┌────────┐ ┌────────┐          │
   │  │✓ react │ │✗ docker│          │
   │  │✓ git   │ │✗ aws   │          │
   │  └────────┘ └────────┘          │
   └──────────────────────────────────┘
```

---

Built with Node.js
