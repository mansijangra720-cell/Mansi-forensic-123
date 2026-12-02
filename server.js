const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Load evidence and quiz data once, when the server starts
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json"), "utf8"));
const SCORES_FILE = path.join(__dirname, "scores.json");

// Allow the Vercel frontend to call this backend
app.use(cors());
app.use(express.json());
// The same server also serves the frontend, so one command runs everything
app.use(express.static(path.join(__dirname, "..", "frontend")));

/* ---------- helpers for the scores file ---------- */
let scores = [];
try {
  scores = JSON.parse(fs.readFileSync(SCORES_FILE, "utf8"));
} catch (err) {
  scores = [];
}

function saveScores() {
  try {
    fs.writeFileSync(SCORES_FILE, JSON.stringify(scores, null, 2));
  } catch (err) {
    // If the disk is read-only, scores still work in memory
    console.warn("Could not write scores.json:", err.message);
  }
}

/* ---------- API routes ---------- */

// Simple check that the server is awake
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "Trace backend" });
});

// Home page of the backend (useful when only the backend is deployed)
app.get("/", (req, res, next) => {
  const indexFile = path.join(__dirname, "..", "frontend", "index.html");
  if (fs.existsSync(indexFile)) return next();
  res.send("Trace backend is running. Try /api/evidence");
});

// All evidence items for the crime scene board
app.get("/api/evidence", (req, res) => {
  res.json(data.evidence);
});

// Quiz questions WITHOUT the answers (the answer stays on the server)
app.get("/api/questions", (req, res) => {
  const safe = data.questions.map(({ id, q, options }) => ({ id, q, options }));
  res.json(safe);
});

// Check one answer: body = { id: 1, choice: 0 }
app.post("/api/quiz/check", (req, res) => {
  const { id, choice } = req.body || {};
  const question = data.questions.find((item) => item.id === id);
  if (!question || !Number.isInteger(choice)) {
    return res.status(400).json({ error: "Send a valid question id and choice." });
  }
  res.json({
    correct: choice === question.answer,
    answer: question.answer,
    why: question.why
  });
});

// Top 5 scores
app.get("/api/scores", (req, res) => {
  const top = [...scores].sort((a, b) => b.score - a.score || a.time - b.time).slice(0, 5);
  res.json(top);
});

// Save a score: body = { name: "Mansi", score: 4 }
app.post("/api/scores", (req, res) => {
  const { name, score } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim().slice(0, 20) : "";
  if (!cleanName || !Number.isInteger(score) || score < 0 || score > data.questions.length) {
    return res.status(400).json({ error: "Send a name (1-20 letters) and a valid score." });
  }
  scores.push({ name: cleanName, score, time: Date.now() });
  saveScores();
  res.status(201).json({ message: "Score saved." });
});

// Unknown API route
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.listen(PORT, () => {
  console.log("Trace is running at http://localhost:" + PORT);
});
