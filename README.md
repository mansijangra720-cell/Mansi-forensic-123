# Trace – A Student Guide to Forensic Science

Trace is a full-stack web app that teaches the basics of forensic science. Explore six pieces of crime scene evidence, read about the branches of forensics, and take a quiz. Quiz answers are checked by the server, and scores are saved to a leaderboard.

## Features
- Interactive crime scene board with six evidence markers
- Branches of forensic science and the steps from scene to courtroom
- 5-question quiz. The answers stay on the server, so they cannot be read in the browser
- Leaderboard with the top 5 scores
- Responsive design for phone, tablet and laptop

## Tech used
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js and Express
- **Storage:** JSON files (`data.json` for content, `scores.json` for scores)

## Project structure
```
trace-fullstack/
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── data.json
│   └── scores.json
└── README.md
```

## How to run
You need Node.js (version 18 or newer).

1. Open a terminal in the `backend` folder:
   ```
   cd backend
   ```
2. Install the packages:
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open **http://localhost:3000** in your browser.

For local use, set `window.API_BASE = ""` in `frontend/config.js`.

The backend also serves the frontend, so you do not need to run anything else.

## Deploy
### 1. Backend on Render
1. Push this project to a public GitHub repository.
2. On render.com, click **New → Web Service** and connect the repository.
3. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
4. Click **Deploy**. Copy the link, for example `https://trace-backend.onrender.com`.
5. Open `<your link>/api/health`. You should see `{"status":"ok"}`.

### 2. Connect the frontend
Open `frontend/config.js` and replace the link with your Render link:
```
window.API_BASE = "https://trace-backend.onrender.com";
```
Commit and push the change.

### 3. Frontend on Vercel
1. On vercel.com, click **Add New → Project** and import the same repository.
2. Set **Root Directory** to `frontend` and **Framework Preset** to **Other**.
3. Leave Build Command and Output Directory empty, then click **Deploy**.

Note: Render's free plan sleeps after a period of no use. The first request can take about a minute. Scores may also reset when the server restarts.

## API
| Method | Route | What it does |
|--------|-------|--------------|
| GET | `/api/evidence` | Returns all evidence items |
| GET | `/api/questions` | Returns quiz questions (no answers) |
| POST | `/api/quiz/check` | Checks one answer. Body: `{ "id": 1, "choice": 0 }` |
| GET | `/api/scores` | Returns the top 5 scores |
| POST | `/api/scores` | Saves a score. Body: `{ "name": "Mansi", "score": 4 }` |

## Author
Made by Mansi, B.Sc. (Hons.) Forensic Science student.
