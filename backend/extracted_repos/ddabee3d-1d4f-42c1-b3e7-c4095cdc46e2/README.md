# St. Peter's College of Engineering & Technology
## Lesson Plan Management System

A full-stack web application for faculty to maintain unit-wise lesson plans
(theory, pedagogy, and laboratory components) and for the Head of Department
and Principal to monitor teaching progress and schedule deviations across
the department.

---

## 1. What this is

This system has two parts:

- **Backend** — a Node.js / Express server that owns all the data and
  business rules (who can log in, who can edit what, the deviation-approval
  rule, etc.). It stores data in JSON files under `server/data/` so there is
  **no database software to install**.
- **Frontend** — the web pages faculty and administration use in the
  browser. Plain HTML/CSS/JavaScript, no build step required.

The frontend never reads or writes data directly — every action goes through
the backend's API, which checks that the logged-in user is actually allowed
to do that action before saving anything. This is what makes it a genuine
client–server application rather than a single offline page.

---

## 2. Requirements

- [Node.js](https://nodejs.org) version 18 or later (includes `npm`).
  To check what you have installed: `node -v`

No other software (no MySQL, no XAMPP, no Docker) is required.

---

## 3. Running it locally

From the project folder, in a terminal:

```
npm install
npm start
```

Then open your browser to:

```
http://localhost:4000
```

The first time you run it, the server automatically creates its data files
under `server/data/` with the default faculty list and sample lesson plan
structure (5 units × 9 theory hours, 2 pedagogy items, 3 lab exercises per
subject). On every run after that, your saved data is reloaded from those
same files — closing the terminal does not erase your work.

To stop the server, press `Ctrl + C` in the terminal.

---

## 4. Default login credentials

You should change these after first login (see §6).

| Role | User | Password |
|---|---|---|
| Faculty | Dr. Tharani Vimal (Cyber Security) | `tharani@123` |
| Faculty | Dr. KV Praveen (Neural Network & Deep Learning) | `praveen@123` |
| Faculty | Ms. Anitha (Object Oriented Software Engineering) | `anitha@123` |
| Faculty | Mr. Jebamani (Renewable Energy Sources) | `jebamani@123` |
| Faculty | Ms. Snowlin (Business Analytics) | `snowlin@123` |
| Faculty | Mr. Livins (Virtualization) | `livins@123` |
| Head of Department | — | `hod@123` |
| Principal | — | `principal@123` |

---

## 5. What each role can do

**Faculty**
- View and update their own subject's lesson plan only (their data is
  scoped server-side — they cannot read or edit another staff member's
  records, even by guessing IDs).
- Mark theory sessions and lab exercises complete.
- If a session's *execution date* differs from its *planned date*, the
  server requires a deviation reason before it can be marked complete —
  this is enforced on the backend, not just hidden in the interface.
- Upload a photo as evidence of a pedagogy method used in class.
- Receive notifications sent by the HOD/Principal.

**Head of Department / Principal**
- View any faculty member's progress dashboard (per-unit and overall
  completion percentages, pedagogy evidence gallery).
- View a department-wide deviation report, filterable by faculty member
  and date range, exportable to CSV.
- Send notifications (general alert, meeting invite, or deadline reminder)
  to one faculty member or to everyone.

---

## 6. Changing passwords

Each user can change their own password after logging in by calling the
`/api/auth/change-password` endpoint (a dedicated settings screen can be
added later if wanted — ask and it can be built in). Alternatively, an
administrator can edit `server/data/users.json` directly while the server
is stopped, and restart it.

---

## 7. Project structure

```
lesson-tracker/
├── package.json
├── server/
│   ├── server.js          # Express app entry point
│   ├── db.js              # JSON file read/write layer ("database")
│   ├── middleware/
│   │   └── auth.js        # session token + role checks
│   ├── routes/
│   │   ├── auth.js        # login, logout, change password
│   │   ├── lessonData.js  # theory/pedagogy/lab CRUD, progress, deviations
│   │   ├── notifications.js
│   │   └── uploads.js     # pedagogy proof-image uploads
│   ├── data/               # auto-created: users.json, lessonData.json, ...
│   └── uploads/             # auto-created: uploaded proof images
└── public/
    ├── index.html
    ├── css/styles.css
    └── js/
        ├── api.js          # fetch() wrapper with auth token
        └── app.js          # all page logic, calls the backend API
```

---

## 8. Notes on this being a "local" deployment

Passwords are stored as plain text in `server/data/users.json` rather than
hashed. This was a deliberate simplification for running on a single
trusted laptop, as discussed when building this — it is **not** suitable
for deploying on a shared server or the open internet as-is. If this ever
needs to run somewhere multiple people access over a network, ask and the
auth layer can be upgraded (hashed passwords, HTTPS, etc.) before that
happens.
