# 🌿 EcoSetu – Clean Today, Green Tomorrow

EcoSetu is an AI-enabled, web-based platform for environmental cleanliness and sanitation management. Citizens report problems such as garbage accumulation, water pollution, blocked drainage and dirty streets; administrators review complaints and assign them to verified sanitation workers; and students and citizens earn eco-points by joining environmental challenges.

> B.Tech (Computer Science & Engineering) Major Project, Acropolis Institute of Technology & Research, Indore (RGPV, Bhopal), July–Dec 2026.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Features](#features)
- [User Roles](#user-roles)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Complaint Lifecycle](#complaint-lifecycle)
- [Database Design](#database-design)
- [API Overview](#api-overview)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Testing](#testing)
- [Limitations](#limitations)
- [Future Work](#future-work)
- [SDG Alignment](#sdg-alignment)
- [Team](#team)

---

## Problem Statement

Many urban and rural communities face improper waste disposal, irregular garbage collection, water supply issues, polluted water bodies and blocked drainage. Existing complaint channels (phone calls, office visits, social media, basic portals) lack centralized monitoring, transparent status updates and coordination with sanitation workers. EcoSetu provides one centralized platform where reporting, assignment, tracking and public participation are connected.

## Features

- **Authentication and RBAC** – secure registration/login with JWT and role-based access
- **Issue reporting** – title, description, category (Garbage, Water Pollution, Drainage, River Pollution, Dirty Streets), image and location
- **Location-based complaints** – interactive map view (Leaflet + OpenStreetMap)
- **Complaint tracking** – Pending → Assigned → In Progress → Resolved
- **Citizen confirmation** – confirm a resolution or reopen the complaint
- **Verified worker registration** – ID proof submission and admin approval
- **Worker dashboard** – view assigned tasks and update progress
- **Admin dashboard** – statistics, complaint management, worker assignment, user management
- **AI assistance** – complaint classification, priority suggestion and work guidance (suggestions only; the admin makes the final decision)
- **Challenges and rewards** – admin-posted challenges with eco-points
- **Analytics** – status distribution, weekly progress and monthly issue charts (Recharts)
- **Profile management** and a responsive UI

## User Roles

| Role | What they can do |
|------|------------------|
| Citizen | Register, report issues, track complaints, confirm/reopen resolutions, join challenges |
| Student | Everything a citizen can do, plus participate in challenges and collect eco-points |
| Worker | Register with ID proof, view assigned tasks, update task progress |
| Admin | Verify workers, review and assign complaints, post challenges, manage users, view analytics and map |

> The first registered account automatically becomes the administrator.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React.js, TypeScript, Tailwind CSS, TanStack Router, Recharts, Axios |
| Maps | Leaflet, OpenStreetMap |
| Backend | Node.js, Express.js (REST API) |
| Database | MongoDB (MongoDB Atlas), Mongoose |
| Security | JWT (`jsonwebtoken`), `dotenv`, `cors` |
| AI | OpenAI API |
| Tools | VS Code, Git/GitHub, Postman |
| Deployment | Vercel |

## System Architecture

```
Browser (React + TypeScript + Tailwind)
        │  HTTPS
        ▼
Vercel (static frontend hosting)
        │  REST / JSON
        ▼
Node.js + Express.js API (JWT, RBAC, business logic, AI module)
        │                         │
        ▼                         ▼
MongoDB Atlas              AI / LLM API
```

Map tiles are loaded by the browser from OpenStreetMap through Leaflet.

## Complaint Lifecycle

```
Pending ──(admin assigns worker)──▶ Assigned ──(worker starts)──▶ In Progress
   ▲                                                                   │
   │                                                          (worker marks complete)
   └────────────(citizen reopens)──── Resolved ◀──────────────────────┘
                                         │
                                 (citizen confirms)
                                         ▼
                                       Closed
```

## Database Design

Main MongoDB collections (via Mongoose):

| Collection | Key fields |
|------------|-----------|
| User | fullName, email (unique), password, role (`citizen`, `student`, `worker`, `admin`), createdAt |
| Complaint | title, description, category, location, image, status, userId, assignedWorker, createdAt |
| Worker | name, email, phone, idProof, assignedComplaints[], availability |
| Challenge | title, description, category, points (default 10), duration, createdAt |
| Reward | userId, points, activity, earnedAt |
| Notification | message, type, createdAt |

## API Overview

Complaint routes are mounted at `/api/complaints` and protected by the JWT middleware.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/complaints` | Create a complaint for the logged-in user (status `Pending`) |
| GET | `/api/complaints` | List all complaints with reporter details |

Other controller functions in the project: `getUserComplaints`, `updateStatus`, `assignWorker` and `getStatistics`.

Protected requests must send the header `Authorization: Bearer <token>`. A missing token returns `401 Authentication required`; an invalid token returns `401 Invalid token`.

## Getting Started

### Prerequisites

- Node.js (LTS) and npm
- A MongoDB Atlas cluster (or a local MongoDB instance)
- An OpenAI API key (optional – the platform falls back to manual categorization without it)

### Installation

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd <repository-folder>

# 2. Backend
cd backend            # adjust to your folder name
npm install
# create a .env file (see below)
npm start             # or: node server.js

# 3. Frontend (in a new terminal)
cd frontend           # adjust to your folder name
npm install
npm run dev
```

The backend runs on `http://localhost:5000` by default.

## Environment Variables

Create a `.env` file in the backend folder:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
PORT=5000
OPENAI_API_KEY=your_openai_api_key
```

> Never commit your `.env` file. Add it to `.gitignore`.

## Project Structure

Backend layout (as documented in the project report):

```
backend/
├── models/
│   ├── User.js
│   ├── Complaint.js
│   ├── Worker.js
│   ├── Challenge.js
│   └── Reward.js
├── controllers/
│   └── complaintController.js
├── routes/
│   └── complaints.js
├── middleware/
│   └── auth.js
└── server.js
```

The frontend is a React + TypeScript application (role-specific dashboards, complaint form, map view, challenges and rewards pages).

## Testing

Black-box, unit and integration testing were planned, and API endpoints were exercised with Postman. Ten test cases are documented in the project report (registration, login/JWT, complaint submission, role-based access, worker assignment, status updates, error handling, complaint tracking, challenges and rewards). At the time of writing, TC002 (database entry verification) is recorded as passed and the remaining cases are marked "Not Executed" in the report.

## Limitations

- Requires an internet connection
- No dedicated Android/iOS app yet
- AI suggestions depend on the quality of the complaint description and on the AI service
- Limited integration with government/municipal systems
- No real-time monitoring of physical sanitation work
- Analytics and reporting can be improved further

## Future Work

- Android and iOS mobile apps
- Integration with municipal complaint systems
- Multilingual support
- Real-time notifications for status updates
- GPS-based worker task tracking
- Advanced AI-based issue analysis and predictive monitoring
- Expanded challenges and reward programs

## SDG Alignment

Supports **SDG 6** (Clean Water and Sanitation), **SDG 11** (Sustainable Cities and Communities) and **SDG 13** (Climate Action).

## Team

| Name | Enrollment No. | Role |
|------|----------------|------|
| Siddhi Verma | 0827CS231256 | Frontend Development and UI/UX Design |
| Priyanshu Rajput | 0827CS231200 | Backend Development and Database Management |
| Sandeep Nayak | 0827CS231233 | Research, Testing and Documentation |

**Guides:** Prof. Urvashi Sharma (Assistant Professor, CSE) and Mr. Prashant Richhariya (Assistant Professor of Practice)

Acropolis Institute of Technology & Research, Indore – Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal.

---

*Clean Today, Green Tomorrow* 🌱
