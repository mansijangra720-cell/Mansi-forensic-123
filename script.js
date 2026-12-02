// API_BASE comes from config.js (your Render backend link)
const API_URL = (window.API_BASE || "").replace(/\/$/, "");
const $ = (id) => document.getElementById(id);

/* Helper: call the backend and return JSON */
async function api(url, options) {
  const res = await fetch(API_URL + url, options);
  if (!res.ok) throw new Error("Request failed: " + res.status);
  return res.json();
}

function postJSON(url, body) {
  return api(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

/* ---------- 1. Fingerprint drawing ---------- */
(function drawFingerprint() {
  const g = $("ridges");
  if (!g) return;
  const ns = "http://www.w3.org/2000/svg";
  let seed = 7;
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  for (let i = 1; i <= 24; i++) {
    const e = document.createElementNS(ns, "ellipse");
    const rx = 6 + i * 7.5;
    const ry = 8 + i * 9.5;
    const circumference = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    const dash = circumference * (0.55 + rand() * 0.3);
    const gap = circumference * (0.04 + rand() * 0.05);
    e.setAttribute("cx", 200);
    e.setAttribute("cy", 250 + (i % 3) * 2);
    e.setAttribute("rx", rx);
    e.setAttribute("ry", ry);
    e.setAttribute("stroke-dasharray", dash + " " + gap + " " + dash * 0.3 + " " + gap);
    e.setAttribute("stroke-dashoffset", rand() * circumference);
    e.setAttribute("transform", "rotate(" + (rand() * 30 - 15).toFixed(1) + " 200 250)");
    g.appendChild(e);
  }
})();

/* ---------- 2. Evidence board (data from /api/evidence) ---------- */
let evidence = [];
const markers = document.querySelectorAll(".marker");

function showEvidence(index) {
  const item = evidence[index];
  if (!item) return;
  $("d-branch").textContent = item.branch;
  $("d-title").textContent = "Evidence " + (index + 1) + ": " + item.title;
  $("d-what").textContent = item.what;
  $("d-collect").textContent = item.collect;
  $("d-lab").textContent = item.lab;
  markers.forEach((m) => m.setAttribute("aria-pressed", m.dataset.id === String(index)));
}

markers.forEach((m) => m.addEventListener("click", () => showEvidence(Number(m.dataset.id))));

async function loadEvidence() {
  try {
    evidence = await api("/api/evidence");
    showEvidence(0);
  } catch (err) {
    $("d-title").textContent = "Could not load evidence";
    $("d-what").textContent = "The server is not responding. The backend may be waking up. Wait a minute and refresh the page.";
  }
}

/* ---------- 3. Quiz (questions from /api/questions, answers checked on the server) ---------- */
let questions = [];
let current = 0;
let score = 0;

function renderQuestion() {
  const box = $("quiz-box");
  const q = questions[current];
  box.textContent = "";

  const count = document.createElement("p");
  count.className = "quiz-count";
  count.textContent = "Question " + (current + 1) + " of " + questions.length;

  const title = document.createElement("h3");
  title.textContent = q.q;

  const wrap = document.createElement("div");
  wrap.className = "options";

  const feedback = document.createElement("p");
  feedback.className = "feedback";

  const next = document.createElement("button");
  next.className = "btn btn-primary";
  next.hidden = true;
  next.textContent = current === questions.length - 1 ? "See my score" : "Next question";
  next.addEventListener("click", () => {
    current++;
    current < questions.length ? renderQuestion() : renderScore();
  });

  q.options.forEach((text, i) => {
    const b = document.createElement("button");
    b.className = "option";
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", () => choose(q.id, i, wrap, feedback, next));
    wrap.appendChild(b);
  });

  box.append(count, title, wrap, feedback, next);
}

async function choose(id, choice, wrap, feedback, next) {
  const buttons = wrap.querySelectorAll(".option");
  buttons.forEach((b) => (b.disabled = true));
  try {
    const result = await postJSON("/api/quiz/check", { id, choice });
    buttons[result.answer].classList.add("correct");
    if (result.correct) {
      score++;
      feedback.textContent = "Correct. " + result.why;
    } else {
      buttons[choice].classList.add("wrong");
      feedback.textContent = "Not quite. " + result.why;
    }
    next.hidden = false;
    next.focus();
  } catch (err) {
    feedback.textContent = "Could not check the answer. Is the server running?";
    buttons.forEach((b) => (b.disabled = false));
  }
}

function renderScore() {
  const box = $("quiz-box");
  const msg =
    score === questions.length ? "Full marks. You think like an examiner." :
    score >= 3 ? "Good work. Review the evidence board for the rest." :
    "Walk the scene again and try once more.";

  box.textContent = "";

  const label = document.createElement("p");
  label.className = "quiz-count";
  label.textContent = "Your score";

  const big = document.createElement("p");
  big.className = "score";
  big.textContent = score + " / " + questions.length;

  const text = document.createElement("p");
  text.className = "feedback";
  text.textContent = msg;

  const form = document.createElement("div");
  form.className = "save-row";
  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 20;
  input.placeholder = "Your name";
  input.setAttribute("aria-label", "Your name");
  const save = document.createElement("button");
  save.className = "btn btn-primary";
  save.type = "button";
  save.textContent = "Save my score";
  form.append(input, save);

  const status = document.createElement("p");
  status.className = "feedback";

  const again = document.createElement("button");
  again.className = "btn btn-ghost";
  again.type = "button";
  again.textContent = "Try again";
  again.addEventListener("click", () => { current = 0; score = 0; renderQuestion(); });

  save.addEventListener("click", async () => {
    const name = input.value.trim();
    if (!name) { status.textContent = "Type your name first."; return; }
    save.disabled = true;
    try {
      await postJSON("/api/scores", { name, score });
      status.textContent = "Score saved.";
      form.hidden = true;
      loadScores();
    } catch (err) {
      status.textContent = "Could not save the score. Try again.";
      save.disabled = false;
    }
  });

  box.append(label, big, text, form, status, again);
}

async function startQuiz() {
  try {
    questions = await api("/api/questions");
    renderQuestion();
  } catch (err) {
    $("quiz-box").textContent = "Could not load the quiz. The backend may be waking up. Wait a minute and refresh the page.";
  }
}

/* ---------- 4. Leaderboard (from /api/scores) ---------- */
async function loadScores() {
  const list = $("score-list");
  try {
    const top = await api("/api/scores");
    list.textContent = "";
    if (top.length === 0) {
      const li = document.createElement("li");
      li.textContent = "No scores yet. Be the first.";
      list.appendChild(li);
      return;
    }
    top.forEach((s) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = s.name;
      const pts = document.createElement("strong");
      pts.textContent = s.score + " / 5";
      li.append(name, pts);
      list.appendChild(li);
    });
  } catch (err) {
    list.textContent = "";
    const li = document.createElement("li");
    li.textContent = "Leaderboard is not available right now.";
    list.appendChild(li);
  }
}

loadEvidence();
startQuiz();
loadScores();
