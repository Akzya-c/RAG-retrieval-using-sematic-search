/**
 * db.js
 * -----
 * Lightweight file-based persistence layer.
 *
 * This project uses JSON files under server/data/ as its data store so that
 * the whole system can be run locally with zero external database setup
 * (no MySQL/Postgres installation required). All reads/writes are funnelled
 * through the functions in this module, so swapping this out for a real
 * database (SQLite/MySQL/Postgres) later only requires changing this file -
 * the rest of the server and the frontend do not need to change.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const LESSON_DATA_FILE = path.join(DATA_DIR, 'lessonData.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

const UNITS_PER_SUBJECT = 5;
const THEORY_HOURS_PER_UNIT = 9;
const PEDAGOGY_ITEMS_PER_UNIT = 2;
const LAB_EXERCISES_PER_UNIT = 3;

// ---------------------------------------------------------------------------
// Initial seed data (Faculty list + default credentials).
// Passwords are plain strings by design for this local deployment - see
// README for the simple "one password per staff member" auth model.
// Change these values in server/data/users.json after first run, or edit
// here before first run, to set real passwords for your department.
// ---------------------------------------------------------------------------
const SEED_USERS = [
  { id: 'tharani', name: 'Dr. Tharani Vimal', role: 'staff', subject: 'Cyber Security', password: 'tharani@123', designation: 'Assistant Professor' },
  { id: 'praveen', name: 'Dr. KV Praveen', role: 'staff', subject: 'Neural Network & Deep Learning', password: 'praveen@123', designation: 'Associate Professor' },
  { id: 'anitha', name: 'Ms. Anitha', role: 'staff', subject: 'Object Oriented Software Engineering', password: 'anitha@123', designation: 'Assistant Professor' },
  { id: 'jebamani', name: 'Mr. Jebamani', role: 'staff', subject: 'Renewable Energy Sources', password: 'jebamani@123', designation: 'Assistant Professor' },
  { id: 'snowlin', name: 'Ms. Snowlin', role: 'staff', subject: 'Business Analytics', password: 'snowlin@123', designation: 'Assistant Professor' },
  { id: 'livins', name: 'Mr. Livins', role: 'staff', subject: 'Virtualization', password: 'livins@123', designation: 'Assistant Professor' },
  { id: 'hod', name: 'Head of Department', role: 'hod', subject: null, password: 'hod@123', designation: 'Head of Department' },
  { id: 'principal', name: 'Principal', role: 'principal', subject: null, password: 'principal@123', designation: 'Principal' }
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  try {
    const raw = fs.readFileSync(file, 'utf-8');
    return raw.trim() ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error(`Failed to read ${file}:`, err.message);
    return fallback;
  }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

function slugify(str) {
  return String(str).replace(/[^a-zA-Z0-9]+/g, '').slice(0, 24);
}

function buildBlankUnit(staffId, subject, unitNum) {
  const unit = { theoryRows: [], pedagogyRows: [], labRows: [] };
  const subjSlug = slugify(subject);

  for (let i = 1; i <= THEORY_HOURS_PER_UNIT; i++) {
    unit.theoryRows.push({
      id: `${staffId}_${subjSlug}_u${unitNum}_t${i}`,
      date: new Date().toISOString().slice(0, 10),
      topic: `Topic ${i} - Unit ${unitNum}`,
      executionDate: null,
      deviationReason: '',
      resources: '',
      completed: false
    });
  }

  for (let i = 1; i <= PEDAGOGY_ITEMS_PER_UNIT; i++) {
    unit.pedagogyRows.push({
      id: `${staffId}_${subjSlug}_u${unitNum}_p${i}`,
      method: `Pedagogy Method ${i}`,
      proofImage: '',
      notes: ''
    });
  }

  for (let i = 1; i <= LAB_EXERCISES_PER_UNIT; i++) {
    unit.labRows.push({
      id: `${staffId}_${subjSlug}_u${unitNum}_l${i}`,
      exercise: `Lab Exercise ${i} - Unit ${unitNum}`,
      date: new Date().toISOString().slice(0, 10),
      completed: false
    });
  }

  return unit;
}

function initStorage() {
  ensureDataDir();

  if (!fs.existsSync(USERS_FILE)) {
    writeJSON(USERS_FILE, SEED_USERS);
  }

  if (!fs.existsSync(LESSON_DATA_FILE)) {
    const users = readJSON(USERS_FILE, SEED_USERS);
    const lessonData = {};
    users.filter(u => u.role === 'staff').forEach(u => {
      lessonData[u.id] = {};
      lessonData[u.id][u.subject] = {};
      for (let unitNum = 1; unitNum <= UNITS_PER_SUBJECT; unitNum++) {
        lessonData[u.id][u.subject][unitNum] = buildBlankUnit(u.id, u.subject, unitNum);
      }
    });
    writeJSON(LESSON_DATA_FILE, lessonData);
  }

  if (!fs.existsSync(NOTIFICATIONS_FILE)) {
    writeJSON(NOTIFICATIONS_FILE, []);
  }

  if (!fs.existsSync(SESSIONS_FILE)) {
    writeJSON(SESSIONS_FILE, {});
  }
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
function getUsers() {
  return readJSON(USERS_FILE, []);
}

function saveUsers(users) {
  writeJSON(USERS_FILE, users);
}

function findUserById(id) {
  return getUsers().find(u => u.id === id);
}

// ---------------------------------------------------------------------------
// Sessions (simple token map: token -> { userId, createdAt })
// ---------------------------------------------------------------------------
function getSessions() {
  return readJSON(SESSIONS_FILE, {});
}

function saveSessions(sessions) {
  writeJSON(SESSIONS_FILE, sessions);
}

function createSession(userId) {
  const sessions = getSessions();
  const token = require('crypto').randomBytes(24).toString('hex');
  sessions[token] = { userId, createdAt: new Date().toISOString() };
  saveSessions(sessions);
  return token;
}

function getSession(token) {
  const sessions = getSessions();
  return sessions[token] || null;
}

function destroySession(token) {
  const sessions = getSessions();
  if (sessions[token]) {
    delete sessions[token];
    saveSessions(sessions);
  }
}

// ---------------------------------------------------------------------------
// Lesson data
// ---------------------------------------------------------------------------
function getLessonData() {
  return readJSON(LESSON_DATA_FILE, {});
}

function saveLessonData(data) {
  writeJSON(LESSON_DATA_FILE, data);
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
function getNotifications() {
  return readJSON(NOTIFICATIONS_FILE, []);
}

function saveNotifications(notifs) {
  writeJSON(NOTIFICATIONS_FILE, notifs);
}

module.exports = {
  initStorage,
  getUsers,
  saveUsers,
  findUserById,
  createSession,
  getSession,
  destroySession,
  getLessonData,
  saveLessonData,
  getNotifications,
  saveNotifications,
  buildBlankUnit,
  UNITS_PER_SUBJECT,
  THEORY_HOURS_PER_UNIT,
  PEDAGOGY_ITEMS_PER_UNIT,
  LAB_EXERCISES_PER_UNIT
};
