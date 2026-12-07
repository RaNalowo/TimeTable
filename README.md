# 🗓️ UniSchedule AI: Intelligent University Timetable System

<div align="center">
  <img src="https://img.shields.io/badge/Python-3.11+-blue.svg" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-0.100+-green.svg" alt="FastAPI">
  <img src="https://img.shields.io/badge/SQLite-3.x-lightgrey.svg" alt="SQLite">
  <img src="https://img.shields.io/badge/JavaScript-ES6-yellow.svg" alt="JavaScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.0+-blueviolet.svg" alt="Tailwind">
  <img src="https://img.shields.io/badge/OpenAI-API-orange.svg" alt="OpenAI">
</div>

## 📖 Project Overview

**UniSchedule AI** is a comprehensive, enterprise-grade web application designed to automate, optimize, and distribute university course schedules. Traditional manual scheduling is highly time-consuming and prone to human errors (e.g., double-booking teachers, room capacity overflows).

This system solves these issues by combining a **Greedy Heuristic Algorithm** with **Large Language Models (LLMs)** to generate conflict-free drafts, process manual adjustments via an interactive drag-and-drop grid, and provide deep analytics for resource management. 

It features a highly modular **Domain-Driven Design (DDD)** architecture, strictly separating core logic, master data, rules, and scheduling workflows.

---

## 🏗️ System Architecture

The project follows a modern **3-Tier Architecture**:
1.  **Presentation Layer (Frontend):** Built with Vanilla JavaScript, HTML5, and Tailwind CSS. Handles DOM manipulation, HTML5 Drag-and-Drop interactions, responsive layout toggling (mobile-friendly), and state management (Dark/Light themes).
2.  **Application Layer (Backend - FastAPI):** Contains all core business logic divided into distinct domains (Core, Master Data, Rules, Scheduling).
3.  **Data Layer (Database):** SQLite managed via SQLAlchemy ORM, connecting entities like Users, Teachers, Rooms, Courses, and ScheduleEntries.

---

## 📂 Detailed Project Structure

```text
TimeTable/
├── .venv/                      # Python virtual environment directory
├── db/                         # Database connection and ORM models
│   ├── __init__.py
│   ├── database.py             # SQLAlchemy engine and session configuration
│   └── models.py               # Core data models (User, Course, ScheduleEntry, etc.)
├── routes/                     # API Route Controllers
│   ├── core/                   # Core functionality routes
│   │   ├── __init__.py
│   │   ├── audit.py            # Audit log endpoints
│   │   ├── auth.py             # Authentication, JWT, and password management
│   │   └── dashboard.py        # Role-based dashboard data and analytics endpoints
│   ├── master_data/            # Master data management routes
│   │   ├── __init__.py
│   │   ├── courses.py          # Course curriculum CRUD
│   │   ├── programs.py         # Academic programs CRUD
│   │   ├── rooms.py            # Room management & vacancy search
│   │   ├── semesters.py        # Semester management
│   │   ├── student_groups.py   # Student cohorts & sub-groups CRUD
│   │   ├── teachers.py         # Faculty profiles & qualifications CRUD
│   │   └── time_slots.py       # Teaching time slots CRUD
│   ├── rules/                  # Scheduling rules & constraints routes
│   │   ├── __init__.py
│   │   ├── availability.py     # Teacher availability matrix endpoints
│   │   ├── hard_constraints.py # Hard constraints (overlaps, lunch breaks)
│   │   └── soft_constraints.py # Soft constraints (gaps, early mornings)
│   ├── scheduling/             # Core scheduling engine routes
│   │   ├── __init__.py
│   │   ├── conflicts.py        # Grid rendering, conflict scanning, drag-drop, publish
│   │   ├── generator.py        # AI/heuristic timetable generation logic
│   │   ├── room_fitting.py     # Smart room assignment logic
│   │   └── validation.py       # Pre-flight data validation checks
│   ├── __init__.py
│   ├── pages.py                # HTML page routing (maps URLs to templates)
│   └── registry.py             # Central router registration
├── services/                   # Core Business Logic Layer
│   ├── __init__.py
│   ├── ai_scheduler.py         # LLM integration (OpenAI) for candidate selection
│   ├── audit.py                # Background event logging service
│   ├── qualifications.py       # Teacher-course matching logic
│   ├── scheduling_data.py      # Availability & lunch break data parsing
│   ├── scoring.py              # Soft constraint optimization scoring engine
│   ├── security.py             # Password hashing (bcrypt) & JWT generation
│   ├── semester_logic.py       # Active semester calculation
│   └── time_slots.py           # Time slot formatting and sorting
├── static/                     # Static frontend assets
│   ├── css/
│   │   └── base.css            # Global styles & Dark Mode overrides
│   └── js/
│       ├── core/               # Core JS Modules
│       │   ├── api.js          # Fetch wrapper with JWT injection
│       │   ├── dashboard.js    # Dashboard rendering & notifications
│       │   ├── login.js        # Login form validation & logic
│       │   ├── sidebar.js      # Dynamic sidebar rendering & theme toggle
│       │   └── ui.js           # Shared UI helpers (modals, notices)
│       ├── master_data/        # Master Data JS Modules
│       │   ├── courses.js
│       │   ├── programs.js
│       │   ├── rooms.js
│       │   ├── semesters.js
│       │   ├── student_groups.js
│       │   ├── teachers.js
│       │   └── time_slots.js
│       ├── rules/              # Rules JS Modules
│       │   ├── availability.js
│       │   ├── hard_constraints.js
│       │   └── soft_constraints.js
│       └── scheduling/         # Scheduling JS Modules
│           ├── generator.js
│           ├── room_fitting.js
│           ├── schedule.js     # Interactive grid, drag-drop, PDF export
│           └── validation.js
├── templates/                  # HTML Templates
│   ├── core/                   # Core HTML Pages
│   │   ├── audit.html
│   │   ├── dashboard.html
│   │   ├── login.html
│   │   ├── room_utilization.html
│   │   ├── student_gaps.html
│   │   └── teacher_workload.html
│   ├── master_data/            # Master Data HTML Pages
│   │   ├── courses.html
│   │   ├── programs.html
│   │   ├── rooms.html
│   │   ├── semesters.html
│   │   ├── student_groups.html
│   │   ├── teachers.html
│   │   ├── time_slots.html
│   │   └── vacancy.html
│   ├── rules/                  # Rules HTML Pages
│   │   ├── availability.html
│   │   ├── hard_constraints.html
│   │   └── soft_constraints.html
│   └── scheduling/             # Scheduling HTML Pages
│       ├── generator.html
│       ├── room_fitting.html
│       ├── schedule.html
│       └── validation.html
├── tests/                      # Automated Test Suites
│   ├── frontend.test.cjs
│   ├── test_assets.py
│   ├── test_js_wiring.py
│   ├── test_pages.py
│   ├── test_scheduling.py
│   └── test_sprint5.py
├── .env                        # Environment variables (local only)
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore configuration
├── AI_SETUP.md                 # AI configuration instructions
├── app.py                      # FastAPI application entry point
├── config.py                   # Global configs (DB, paths, keys)
├── courses_cs.csv              # Seed data: Computer Science courses
├── courses_is.csv              # Seed data: Information Systems courses
├── database.db                 # SQLite database file
├── init_db.py                  # Database initialization & CSV seeder
├── README.md                   # Project documentation
├── requirements.txt            # Production dependencies
├── requirements-dev.txt        # Development/Test dependencies
├── rooms.csv                   # Seed data: Campus rooms
├── student_groups.csv          # Seed data: Student cohorts
├── teachers.csv                # Seed data: Faculty profiles
└── users.csv                   # Seed data: User accounts


✨ Core Features Deep Dive
👑 Administrator (Admin)
Smart Generation: Generates timetables respecting Hard Constraints (no double-booking, lunch breaks) and Soft Preferences (avoid early mornings, compact days). Supports "Block Scheduling" (moving multi-hour classes as a single entity).

Interactive Grid Review: A dynamic weekly/daily grid. Admins can drag and drop class cards. Any manual edit invalidates the publication state, forcing a re-scan.

Conflict Prevention: Publishing is strictly blocked if any fatal conflicts exist.

Approval Workflows: Manage room booking requests from teachers and schedule change requests.

Analytics & Insights: Dedicated dashboards for Teacher Workload, Classroom Utilization, and Student Schedule Gap Analysis.

Audit Log: Traceable, immutable logs tracking all critical administrative actions.

👨‍🏫 Teacher
Availability Matrix: Submit preferred, neutral, and blocked timeslots. The AI algorithm strictly respects "blocked" periods.

Room Booking Workflow: Search for vacant classrooms, submit a booking request, and receive real-time notifications.

Personal Timetable: View a tailored weekly/daily schedule.

👨‍🎓 Student
Sub-Group Isolation: Large cohorts split into sub-groups (e.g., IS-23-AI-1, IS-23-AI-2) for labs. The backend filters the grid so students only see full-group Lectures and their specific Lab/Practice groups. No overlapping confusion!

Responsive Mobile UI: The grid seamlessly transforms into a horizontally scrollable view on mobile devices.

PDF Export: One-click download of a personalized, print-friendly timetable.

🚀 Getting Started & Installation
1. Prerequisites
Python 3.11 or higher

(Optional) OpenAI API Key for AI-assisted mode

2. Installation Steps
bash
# 1. Clone the repository
git clone https://github.com/your-username/TimeTable.git
cd TimeTable

# 2. Create and activate a virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt
3. Environment Variables
Create a .env file in the root directory and configure it based on .env.example:

env
# Application Config
JWT_SECRET=your_super_secret_key_here

# Database (Defaults to SQLite)
DATABASE_URL=sqlite:///./database.db

# AI Integration (Optional)
OPENAI_API_KEY=sk-proj-xxxx...
OPENAI_MODEL=gpt-4o-mini
4. Database Setup & Seeding
Run the initialization script to create SQLite tables and import seed data from the CSV files:

bash
python init_db.py
5. Run the Application
bash
uvicorn app:app --reload
Access the application at: http://127.0.0.1:8000

🧪 Demo Accounts
Role	Email / ID	Default Password
Admin	admin@sdu.edu.kz	Admin123!
Teacher	k.mamay@sdu.edu.kz	Teacher123!
Student	230103221@sdu.edu.kz	Student123!
🧠 Technical Highlights & Algorithms
Block Scheduling Logic: If a course requires 2 consecutive hours, the generator searches for adjacent time slots, locks the same room, and assigns the same teacher.

Sub-Group Validation: When querying the grid, the backend parses user.sub_group and validates it against ScheduleEntry.sub_group and session_type.

Cascade Cleanup: When regenerating a timetable, the system automatically purges old ChangeRequests to prevent foreign key constraint failures.

LLM-Assisted Selection: The system generates up to 3 candidate timetables. If enabled, an OpenAI model evaluates the metrics and selects the optimal one based on admin preferences.

👥 Team Contributions (Practice Group 10-p)
Rana Omarkhan - Project Manager & Backend Developer

Yerkezhan Chakenova - ML Engineer & Data Analyst

Nursanat Mussa - Backend Developer & QA

Aru Shaken - UI/UX Designer & Frontend Developer
