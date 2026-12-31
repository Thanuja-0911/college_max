# CollegeMax — Full-Stack Mohan Babu University Campus Network

CollegeMax is a genuine full-stack student networking, mentorship, and collaboration platform tailored for **Mohan Babu University (MBU)** students and mentors.

---

## 🏛️ Architecture & Tech Stack

```text
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Port 3000)                     │
│               React + Vite + TypeScript + Tailwind          │
│                                                             │
│  - Centralized Service Layer (auth, user, profile, chat...) │
│  - TanStack Query (server state & caching)                  │
│  - Socket.io Client (Real-time events, typing, presence)    │
│  - WebRTC Peer Connection (Voice & Video Call Modal)        │
│  - Polished MBU Campus Theme & Responsive UI Components     │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               │ HTTPS / REST API (/api/*)
                               │ WebSocket (/socket.io)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Port 5000)                      │
│                  Node.js + Express + TypeScript             │
│                                                             │
│  - JWT & Password Hashing Auth (bcrypt, HTTP-only cookies)  │
│  - Ownership & Role-Based Authorization Middleware          │
│  - Express REST APIs (Auth, Profile, Search, Projects, ...) │
│  - Realtime Engine (Socket.io: Presence, Chat, Signaling)   │
│  - Recommendation Engine (Rule-based campus scoring)        │
│  - AI Service (Gemini API with DB tool execution)           │
│  - Multer File Uploads (Static storage with public URLs)    │
│  - Comprehensive Automated Test Suite (Vitest + Supertest)  │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                     DATABASE (Prisma ORM)                   │
│          SQLite (Local zero-config) / PostgreSQL / Supabase │
│                                                             │
│  Users, Profiles, Colleges, Skills, UserSkills, Interests,  │
│  Projects, ProjectMembers, Experience, Achievements,        │
│  Connections, Conversations, Messages, Notifications,       │
│  MentorProfiles, MentorshipRequests, TeamPosts, Reports     │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
# In project root:
npm run build
```

### 2. Seed Database
```bash
npm run seed
```
Populates the database with:
- Mohan Babu University college record
- 50 Realistic MBU students across CSE, AI & DS, IT, ECE, MECH
- 10 Verified campus mentors
- 10 Alumni at top tech companies
- 20 Collaborative student projects
- Hackathon team posts

### 3. Run Automated Tests
```bash
npm test
```
Runs 19 automated integration tests covering Authentication, Profiles, Search, Connections, Messaging privacy, and AI Tool Calling.

### 4. Start Development Servers
```bash
npm run dev
```
- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:5000](http://localhost:5000)
- **Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🔑 Pre-Seeded Test Credentials

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Senior Student** | `student1@mbu.asia` | `Password123!` | 4th Year CSE, Java, Spring Boot, DSA, placed at Infosys |
| **Junior Student** | `student2@mbu.asia` | `Password123!` | 2nd Year AI & DS, Python, PyTorch, Hackathon lead |
| **Faculty Mentor** | `mentor@mbu.asia` | `Password123!` | Ph.D CSE, System Design & DSA Mentor |
| **Platform Admin** | `admin@mbu.asia` | `Admin123!` | MBU Admin with Moderation & Telemetry Dashboard |

*(Fast-login buttons are also available on the Login screen for instant access!)*

---

## 🧪 Two-User Acceptance Workflow

1. Open **Browser A** (e.g. Chrome) and log in as `student1@mbu.asia`.
2. Open **Browser B** (e.g. Edge or Incognito) and log in as `student2@mbu.asia`.
3. In **Browser B**, go to **Find Students** and search for `"Java"` or filter by **CSE** department.
4. Click **Connect** on Rahul Sharma's profile.
5. In **Browser A**, view the real-time notification badge, navigate to **Connections**, and click **Accept**.
6. Open **Messages & Calls** in both browsers:
   - Type in Browser A: observe real-time typing indicator in Browser B.
   - Send message: message immediately arrives in Browser B via WebSocket and persists in database.
   - Refresh both browsers: full conversation history remains intact.
7. Click **Voice / Video Call** in Chat:
   - WebRTC signaling triggers an incoming call modal on the recipient's screen.
   - Accepts with microphone & camera stream controls.
8. Click **MBU AI Assistant** in the top navbar:
   - Ask `"Find a senior who knows Java"` -> AI queries the real database and returns matching student cards with direct profile links.
