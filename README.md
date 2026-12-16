# TeamFlow — Smart Project & Task Management Platform

TeamFlow is a full-stack project and team task management SaaS built with **Next.js (App Router)**, **JavaScript**, **React**, **Tailwind CSS**, **MongoDB (Mongoose)**, and **Google Gemini AI**.

---

## Features

- **Authentication & Workspaces**: Signup, login, logout, HTTP-only JWT cookie sessions, profile & password management, and multi-workspace switching with strict workspace-level access control.
- **Dashboard**: Live metrics for total projects, total tasks, completed tasks, pending tasks, overdue tasks, interactive project progress & task distribution charts, upcoming deadlines, and recent activity feed.
- **Project Management**: Create, edit, and delete projects with descriptions, deadlines, status (`Active`, `On Hold`, `Completed`), color badges, team member assignments, and automatic progress calculation.
- **Task Management**: Full CRUD with title, description, assignee, priority (`Low`, `Medium`, `High`), status (`To Do`, `In Progress`, `Completed`), due date, search, and filters (`Assigned to Me` vs `All Workspace Tasks`).
- **Interactive Kanban Board**: Three-column drag-and-drop board (`To Do`, `In Progress`, `Completed`) that persists status changes to MongoDB immediately.
- **Gemini AI Assistant**:
  - **Task Generator**: Enter a project description to generate 5–10 structured tasks, review/edit/select them, and save directly into a project.
  - **Project Summary**: Analyze existing project tasks to summarize completed/pending work, flag overdue tasks, and suggest next actions.
  - Handles a missing `GEMINI_API_KEY` gracefully with setup guidance instead of crashing.
- **Activity Tracking**: Automatically logs project creation, task additions, assignments, completions, deadline updates, and workspace member additions in MongoDB.

---

## Tech Stack

- **Framework**: Next.js (App Router, JavaScript only — no TypeScript)
- **UI**: React, Tailwind CSS, Lucide React icons
- **Database**: MongoDB with Mongoose
- **Authentication**: `bcryptjs` password hashing + `jose` JWT HTTP-only session cookies
- **AI**: Google Gemini API (`gemini-2.5-flash`)

---

## Setup Instructions

### 1. Prerequisites

- **Node.js** 18+ (tested on Node 22)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 2. Environment Variables

Copy `.env.example` to `.env.local` (already pre-created for local dev) and configure:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/teamflow
JWT_SECRET=replace-with-a-strong-random-secret
GEMINI_API_KEY=your-google-gemini-api-key
```

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string (defaults to `mongodb://127.0.0.1:27017/teamflow`) |
| `JWT_SECRET` | Yes | Secret key used to sign session JWT cookies |
| `GEMINI_API_KEY` | Optional | Google Gemini API key from Google AI Studio. If omitted, the rest of the app works normally and the AI page shows a setup banner. |

### 3. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Pages

| Route | Page |
| --- | --- |
| `/` | Landing Page |
| `/login` | Login |
| `/signup` | Signup |
| `/dashboard` | Dashboard |
| `/projects` | All Projects |
| `/projects/[id]` | Project Details |
| `/kanban` | Kanban Board |
| `/tasks` | My Tasks |
| `/ai` | AI Assistant |
| `/settings` | Profile & Settings |
