# PaperPulse

**Important topics and likely questions from previous year university papers, with accuracy you can check.**

PaperPulse reads old question papers for one subject, finds the topics that come again and again, and builds an important topics guide for the next exam. It then **backtests** itself: it hides one year's paper, predicts that year using only older papers, and shows how many predicted topics really came.

Version 1 supports **AKTU** (Dr. A.P.J. Abdul Kalam Technical University), starting with **BCS301 Data Structures**.

> PaperPulse is a study aid. It shows important topics based on past papers. It does not guarantee what will be asked.

---

## The problem

Before exams, students search for "important questions" in random PDFs and chat groups. These lists:

- do not say **why** a topic is important,
- are never **checked** against real results,
- take hours to make by hand from 5–6 old papers.

PaperPulse makes this list from the real papers in seconds, gives a reason for every topic, and measures how accurate the method was in past years.

## Features

| Feature | What it does |
|---|---|
| **Upload** | Upload a question paper PDF and choose university, subject, year and session. |
| **AI tagging** | Claude splits the paper into questions and tags each with marks, syllabus unit and topics. |
| **Demo mode** | No API key? The app still works with a simple keyword tagger. A "Demo mode" badge is shown. |
| **Dashboard** | How many years each topic appeared, marks per unit, and unit weight year by year. |
| **Backtesting** | Pick a year, see predicted vs actual topics side by side, with precision, recall and a random-guess baseline. |
| **Topics guide** | Ranked topics for next year (High / Medium / Low), each with a reason like "Appeared in 4 of 4 years". |
| **Likely questions** | With an API key, Claude writes practice questions for the top topics in the style of past papers. |
| **Sample data** | A seed script loads 4 years of made-up practice papers (clearly marked "Sample data") so you can try everything without real PDFs. |
| **Clear errors** | Scanned/blurry PDF, wrong file type, missing fields, duplicate paper, AI failure and database down all show a clear message and a hint. |

## How backtesting works

Say we have papers from **2021, 2022, 2023 and 2024**.

1. **Hide 2024.** Use only 2021–2023.
2. **Score every topic** from those 3 years:
   - **50% frequency**: in how many years did it appear?
   - **30% recency**: recent years count more (oldest year weight 1, then 2, then 3).
   - **20% marks**: how many marks did it carry, compared with the biggest topic?
3. **Pick the top K topics.** By default K is half the number of topics a paper usually covers, so the list stays short and focused. You can change K with a slider.
4. **Compare with the real 2024 paper:**
   - **Precision** = predicted topics that really appeared ÷ all predicted topics
   - **Recall** = real topics that we predicted ÷ all real topics
   - Lists of **matched**, **missed** and **wrongly predicted** topics
5. **Compare with a random guess.** If you picked topics at random, precision would be about (topics in the real paper ÷ all syllabus topics). The method is useful only if it beats this.
6. **Repeat for every year** that has older papers, and show the trend.

Finally, the guide for next year uses **all** years with the same scoring.

**Why a fixed topic list?** Every subject has a syllabus file (`server/syllabi/aktu/BCS301.json`) with a fixed list of topics. Claude must choose topics only from this list. Without it, the same topic could get a different name each year ("AVL tree" vs "AVL rotations"), and topics could never be matched across years.

## Tech stack

- **Frontend:** React (Vite), Tailwind CSS, Recharts, React Router
- **Backend:** Node.js, Express 5
- **Database:** MongoDB Atlas with Mongoose
- **AI:** Claude API through the Anthropic SDK (`@anthropic-ai/sdk`), using structured outputs so answers always match a schema
- **PDF text:** pdf-parse
- **Tests:** Node's built-in test runner (`node --test`)

## Project structure

```
paperpulse/
├── client/                    React app
│   └── src/
│       ├── api.js             all API calls + error handling
│       ├── SubjectContext.jsx selected subject, demo-mode status
│       ├── components/        Layout, cards, error box, badges
│       ├── hooks/             useApi, useChartColors
│       └── pages/             Upload, Dashboard, Backtest, Guide
└── server/                    Express API
    ├── index.js               app setup, "database not connected" guard
    ├── models/Paper.js        Paper with embedded Questions
    ├── syllabi/aktu/          one JSON file per subject (units + topics + keywords)
    ├── services/
    │   ├── pdfService.js      PDF to text, detects scanned PDFs
    │   ├── aiTagger.js        Claude tagging + likely questions
    │   ├── fallbackTagger.js  Demo mode: question splitting + keyword tagging
    │   ├── analysis.js        topic statistics
    │   └── predictor.js       scoring, backtesting, guide
    ├── routes/                papers + analysis endpoints
    ├── scripts/               seed script + sample data
    └── test/                  unit tests for scoring and backtesting
```

### Data model

- **Paper:** `university`, `subjectCode`, `subjectName`, `year`, `session`, `rawText`, `questions[]`, `taggedBy` (`ai` or `keyword`), `isSample`
- **Question:** `text`, `marks`, `unit`, `topics[]`

`university` is a normal field everywhere. To add a new university or subject, add a syllabus JSON file at `server/syllabi/<university>/<SUBJECTCODE>.json`. No code change is needed.

## Setup

### Requirements

- Node.js 20 or newer
- A MongoDB Atlas cluster (the free tier is fine), or a local MongoDB
- Optional: an Anthropic API key. Without it the app runs in Demo mode.

### 1. Install

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Environment files

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env`:

| Variable | Meaning |
|---|---|
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `ANTHROPIC_API_KEY` | Your Anthropic key. Leave empty for Demo mode |
| `CLAUDE_MODEL` | Optional. Default `claude-sonnet-5-5` |
| `PORT` | Optional. Default `5000` |
| `CLIENT_ORIGIN` | Optional. Default `http://localhost:5173` |

In MongoDB Atlas, add your IP address under **Network Access**, or the server cannot connect.

### 3. Load sample data

```bash
cd server
npm run seed
```

This adds 4 years (2021–2024) of **made-up** BCS301 practice papers. They are marked "Sample data" everywhere in the app. Running it again replaces only the sample papers.

### 4. Run

In two terminals:

```bash
# terminal 1
cd server
npm run dev        # API on http://localhost:5000

# terminal 2
cd client
npm run dev        # app on http://localhost:5173
```

### 5. Tests

```bash
cd server
npm test
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/status` | Database and AI status (Demo mode badge) |
| GET | `/api/subjects` | Supported subjects from syllabus files |
| GET | `/api/papers?university=&subjectCode=` | List papers |
| POST | `/api/papers/upload` | Upload a PDF (form fields: `pdf`, `university`, `subjectCode`, `year`, `session`) |
| DELETE | `/api/papers/:id` | Delete a paper |
| GET | `/api/analysis/:university/:subjectCode/dashboard` | Topic and unit statistics |
| GET | `/api/analysis/:university/:subjectCode/backtest?year=&k=` | Backtest one year + trend |
| GET | `/api/analysis/:university/:subjectCode/guide` | Ranked important topics for next year |
| POST | `/api/analysis/:university/:subjectCode/guide/likely-questions` | AI practice questions (needs API key) |

Errors always look like `{ "error": "...", "hint": "..." }`.

## Screenshots

> Add your screenshots to `docs/screenshots/` and they will show here.

| Dashboard | Backtesting |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Backtesting](docs/screenshots/backtest.png) |

| Topics guide | Upload |
|---|---|
| ![Topics guide](docs/screenshots/guide.png) | ![Upload](docs/screenshots/upload.png) |

## Limits of version 1

- Scanned or photo PDFs cannot be read yet (no OCR).
- Only AKTU BCS301 has a syllabus file. The topic list is based on the syllabus outline; check it against the latest official syllabus.
- Demo mode keyword tagging is simpler than AI tagging, so tags can be less accurate.
- The sample data is made up. Real accuracy can only be measured with real papers.

## Ideas for later

- OCR for scanned papers
- More AKTU subjects and other universities (only new syllabus files needed)
- Unit-level and question-type predictions (numerical vs theory)
- Let students mark topics as "done" in the guide
