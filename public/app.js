// Word count
document.getElementById("resumeInput").addEventListener("input", (e) => {
  const words = e.target.value.trim().split(/\s+/).filter(Boolean).length;
  document.getElementById("resumeCount").textContent = `${words} words`;
});
document.getElementById("jdInput").addEventListener("input", (e) => {
  const words = e.target.value.trim().split(/\s+/).filter(Boolean).length;
  document.getElementById("jdCount").textContent = `${words} words`;
});

// ─── File Upload ─────────────────────────────────────────────
const dropZone = document.getElementById("fileDropZone");
const fileInput = document.getElementById("resumeFile");

// Click to upload
dropZone.addEventListener("click", (e) => {
  if (e.target.closest(".file-remove") || e.target.closest(".file-browse")) return;
  if (!document.getElementById("fileSuccess").classList.contains("hidden")) return;
  fileInput.click();
});

// Drag events
dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

// File input change
fileInput.addEventListener("change", () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
});

async function handleFile(file) {
  const validTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ];
  const ext = file.name.split(".").pop().toLowerCase();
  const validExts = ["pdf", "doc", "docx", "txt"];

  if (!validTypes.includes(file.type) && !validExts.includes(ext)) {
    alert("Please upload a PDF, DOC, DOCX, or TXT file.");
    return;
  }

  // Show loading state
  document.getElementById("fileUploadContent").innerHTML = `
    <div class="file-loading">
      <div class="spinner"></div>
      <span>Reading ${file.name}...</span>
    </div>
  `;

  try {
    const formData = new FormData();
    formData.append("resume", file);

    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await res.json();

    if (data.error) {
      alert("Error reading file: " + data.error);
      resetFileUpload();
      return;
    }

    // Put extracted text into textarea
    document.getElementById("resumeInput").value = data.text;
    document.getElementById("resumeInput").dispatchEvent(new Event("input"));

    // Show success state
    document.getElementById("fileUploadContent").classList.add("hidden");
    document.getElementById("fileSuccess").classList.remove("hidden");
    document.getElementById("fileName").textContent = file.name;

  } catch (err) {
    alert("Failed to process file: " + err.message);
    resetFileUpload();
  }
}

function removeFile(e) {
  e.stopPropagation();
  document.getElementById("resumeInput").value = "";
  document.getElementById("resumeInput").dispatchEvent(new Event("input"));
  fileInput.value = "";
  resetFileUpload();
}

function resetFileUpload() {
  document.getElementById("fileUploadContent").classList.remove("hidden");
  document.getElementById("fileUploadContent").innerHTML = `
    <div class="file-icon">📎</div>
    <p class="file-main-text">Drag & drop your resume here</p>
    <p class="file-sub-text">or <span class="file-browse" onclick="document.getElementById('resumeFile').click()">browse files</span></p>
    <p class="file-formats">Supports: PDF, DOC, DOCX, TXT</p>
  `;
  document.getElementById("fileSuccess").classList.add("hidden");
}

let currentData = null;

async function analyze() {
  const resume = document.getElementById("resumeInput").value.trim();
  const jd = document.getElementById("jdInput").value.trim();
  if (!resume || !jd) return alert("Please paste both your resume and the job description.");

  const btn = document.getElementById("analyzeBtn");
  const loading = document.getElementById("loading");
  const results = document.getElementById("results");

  btn.disabled = true;
  loading.classList.remove("hidden");
  results.classList.add("hidden");

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume, jobDescription: jd }),
    });
    currentData = await res.json();
    if (currentData.error) return alert("Error: " + currentData.error);
    renderResults(currentData);
  } catch (err) {
    alert("Connection error: " + err.message);
  } finally {
    btn.disabled = false;
    loading.classList.add("hidden");
  }
}

function renderResults(d) {
  document.getElementById("results").classList.remove("hidden");

  // ATS Score animation
  const score = d.atsScore;
  const circle = document.getElementById("scoreCircle");
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (score / 100) * circumference;

  let color, labelClass, labelText;
  if (score < 30) { color = "#ff5252"; labelClass = "label-low"; labelText = "Low Match"; }
  else if (score < 50) { color = "#ff9100"; labelClass = "label-mid"; labelText = "Partial Match"; }
  else if (score < 75) { color = "#00e676"; labelClass = "label-good"; labelText = "Good Match"; }
  else { color = "#6c63ff"; labelClass = "label-great"; labelText = "Excellent Match"; }

  circle.style.stroke = color;
  setTimeout(() => { circle.style.strokeDashoffset = offset; }, 100);

  const numEl = document.getElementById("scoreNum");
  numEl.style.color = color;
  animateNumber(numEl, 0, score, 1200);

  document.getElementById("scoreLabel").className = "score-label " + labelClass;
  document.getElementById("scoreLabel").textContent = labelText;
  document.getElementById("scoreRole").textContent = `Detected Role: ${d.jobRole.charAt(0).toUpperCase() + d.jobRole.slice(1)}`;

  // Breakdown
  const bd = d.scoreBreakdown;
  const colors = { keywordMatch: "#00d2ff", skillMatch: "#6c63ff", contentSimilarity: "#ff9100" };
  const labels = { keywordMatch: "Keyword Match", skillMatch: "Skill Match", contentSimilarity: "Content Similarity" };
  let bdHtml = "";
  for (const [key, val] of Object.entries(bd)) {
    bdHtml += `
      <div class="bd-card">
        <div class="bd-score" style="color:${colors[key]}">${val.score}%</div>
        <div class="bd-label">${labels[key]}</div>
        <div class="bd-bar"><div class="bd-fill" style="width:${val.score}%;background:${colors[key]}"></div></div>
        <div class="bd-weight">Weight: ${val.weight}</div>
        <div class="bd-detail">${val.detail}</div>
      </div>`;
  }
  document.getElementById("breakdownGrid").innerHTML = bdHtml;

  // Analysis tab
  renderAnalysis(d);
  renderKeywords(d);
  renderSkills(d);
  renderSuggestions(d);
  renderCerts(d);
  renderYouTube(d);

  document.getElementById("results").scrollIntoView({ behavior: "smooth" });
}

function renderAnalysis(d) {
  // Flow cards
  document.getElementById("analysisFlow").innerHTML = `
    <div class="flow-card step1">
      <div class="flow-num">Step 1</div>
      <h4>Text Tokenization</h4>
      <p>Both resume (${d.stats.resumeWordCount} words) and job description (${d.stats.jdWordCount} words) are broken into individual tokens. Stop words (the, is, and...) are removed to focus on meaningful terms.</p>
    </div>
    <div class="flow-card step2">
      <div class="flow-num">Step 2</div>
      <h4>Keyword Extraction</h4>
      <p>${d.stats.totalJdKeywords} unique keywords extracted from the JD. Each keyword is searched in your resume. Found ${d.stats.matchedKeywords} matches, missing ${d.stats.missingKeywords} keywords.</p>
    </div>
    <div class="flow-card step3">
      <div class="flow-num">Step 3</div>
      <h4>Skill Categorization</h4>
      <p>Skills are categorized into groups: Programming, Frameworks, Databases, Cloud/DevOps, Data/AI, Tools, Soft Skills. N-gram matching catches multi-word skills like "machine learning".</p>
    </div>
    <div class="flow-card step4">
      <div class="flow-num">Step 4</div>
      <h4>TF-IDF Similarity</h4>
      <p>Term Frequency (TF) vectors are computed for both documents. Cosine similarity measures how close they are in vector space: ${d.similarity}% similarity.</p>
    </div>
    <div class="flow-card step5">
      <div class="flow-num">Step 5</div>
      <h4>ATS Score Calculation</h4>
      <p>Final score = Keyword Match (35%) + Skill Match (40%) + Content Similarity (25%). Your score: <strong>${d.atsScore}%</strong></p>
    </div>
  `;

  // Stats
  document.getElementById("statsGrid").innerHTML = `
    <div class="stat-card"><div class="stat-num">${d.stats.resumeWordCount}</div><div class="stat-label">Resume Words</div></div>
    <div class="stat-card"><div class="stat-num">${d.stats.jdWordCount}</div><div class="stat-label">JD Words</div></div>
    <div class="stat-card"><div class="stat-num">${d.stats.totalJdKeywords}</div><div class="stat-label">JD Keywords</div></div>
    <div class="stat-card"><div class="stat-num">${d.stats.matchedKeywords}</div><div class="stat-label">Keywords Found</div></div>
    <div class="stat-card"><div class="stat-num">${d.stats.missingKeywords}</div><div class="stat-label">Keywords Missing</div></div>
    <div class="stat-card"><div class="stat-num">${d.similarity}%</div><div class="stat-label">Cosine Similarity</div></div>
  `;
}

function renderKeywords(d) {
  let html = `
    <div class="kw-panel">
      <h3><span style="color:var(--green)">✓</span> Matched Keywords (${d.keywords.matched.length})</h3>
      <div class="kw-list">${d.keywords.matched.map(k => `<span class="kw-tag kw-match">${esc(k)}</span>`).join("") || "<span style='color:var(--dim)'>None found</span>"}</div>
    </div>
    <div class="kw-panel">
      <h3><span style="color:var(--red)">✗</span> Missing Keywords (${d.keywords.missing.length})</h3>
      <div class="kw-list">${d.keywords.missing.map(k => `<span class="kw-tag kw-miss">${esc(k)}</span>`).join("") || "<span style='color:var(--dim)'>None — great job!</span>"}</div>
    </div>
  `;
  document.getElementById("kwGrid").innerHTML = html;
}

function renderSkills(d) {
  const allCategories = new Set([...Object.keys(d.skills.jdSkills), ...Object.keys(d.skills.resumeSkills)]);
  let html = "";

  for (const cat of allCategories) {
    const jd = d.skills.jdSkills[cat];
    const resume = d.skills.resumeSkills[cat];
    const matches = d.skills.matches[cat];
    const gaps = d.skills.gaps[cat];
    const label = jd?.label || resume?.label || cat;

    html += `<div class="skill-category"><h4>${label}</h4><div class="skill-row">`;

    // Matched
    if (matches) {
      html += `<div class="skill-col"><h5>Matched ✓</h5><div class="skill-pills">${matches.skills.map(s => `<span class="pill pill-match">${s}</span>`).join("")}</div></div>`;
    }

    // Gaps
    if (gaps) {
      html += `<div class="skill-col"><h5>Missing from Resume ✗</h5><div class="skill-pills">${gaps.skills.map(s => `<span class="pill pill-gap">${s}</span>`).join("")}</div></div>`;
    }

    // Extra (in resume but not JD)
    if (resume && !jd) {
      html += `<div class="skill-col"><h5>Extra (in resume only)</h5><div class="skill-pills">${resume.skills.map(s => `<span class="pill pill-extra">${s}</span>`).join("")}</div></div>`;
    }

    html += `</div></div>`;
  }

  if (!html) html = `<p style="color:var(--dim)">No categorized skills detected. Try adding more technical terms.</p>`;
  document.getElementById("skillsContent").innerHTML = html;
}

function renderSuggestions(d) {
  const icons = ["💡", "🎯", "📝", "⚡", "🔧", "📋"];
  let html = d.suggestions.map((s, i) =>
    `<div class="suggestion-item"><div class="sug-icon">${icons[i % icons.length]}</div><div class="sug-text">${esc(s)}</div></div>`
  ).join("");
  document.getElementById("suggestionsContent").innerHTML = html;
}

function renderCerts(d) {
  if (d.certifications.length === 0) {
    document.getElementById("certsContent").innerHTML = `<p style="color:var(--dim)">No specific certifications suggested — your skills match well!</p>`;
    return;
  }
  let html = d.certifications.map(c => `
    <div class="cert-card">
      <div class="cert-info">
        <h4>${esc(c.name)} <span class="cert-skill">for: ${esc(c.forSkill)}</span></h4>
        <p>${esc(c.provider)}</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <span class="cert-badge">FREE</span>
        <a class="cert-link" href="${c.url}" target="_blank" rel="noopener">Enroll →</a>
      </div>
    </div>
  `).join("");
  document.getElementById("certsContent").innerHTML = html;
}

function renderYouTube(d) {
  let html = `<p style="color:var(--dim);margin-bottom:16px;">Curated for role: <strong style="color:var(--cyan)">${d.jobRole}</strong></p>`;
  html += d.youtubeResources.map(v => `
    <div class="yt-card">
      <div class="yt-info">
        <h4>${esc(v.title)}</h4>
        <p>Channel: ${esc(v.channel)}</p>
      </div>
      <a class="yt-link" href="${v.url}" target="_blank" rel="noopener">▶ Watch</a>
    </div>
  `).join("");
  document.getElementById("ytContent").innerHTML = html;
}

function switchTab(name) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
  document.querySelector(`[onclick="switchTab('${name}')"]`).classList.add("active");
  document.getElementById("tab-" + name).classList.add("active");
}

function animateNumber(el, from, to, duration) {
  const start = performance.now();
  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function esc(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
