const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const TOTAL_ITEMS_PER_UNIT =
  db.THEORY_HOURS_PER_UNIT + db.PEDAGOGY_ITEMS_PER_UNIT + db.LAB_EXERCISES_PER_UNIT;

function computeUnitProgress(unit) {
  const total = db.THEORY_HOURS_PER_UNIT + db.LAB_EXERCISES_PER_UNIT; // pedagogy has no "completed" flag
  let done = 0;
  unit.theoryRows.forEach(r => { if (r.completed) done++; });
  unit.labRows.forEach(r => { if (r.completed) done++; });
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function getStaffSubjectRecord(data, staffId) {
  const user = db.findUserById(staffId);
  if (!user || user.role !== 'staff') return null;
  const subject = user.subject;
  if (!data[staffId] || !data[staffId][subject]) return null;
  return { subject, units: data[staffId][subject] };
}

/**
 * GET /api/lesson-data/me
 * Staff: returns their own subject's full unit data + progress summary.
 */
router.get('/me', requireAuth, requireRole('staff'), (req, res) => {
  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.user.id);
  if (!record) return res.status(404).json({ error: 'No lesson plan data found for your account.' });

  const unitsWithProgress = {};
  let totalDone = 0, totalAll = 0;
  for (const unitNum in record.units) {
    const progress = computeUnitProgress(record.units[unitNum]);
    unitsWithProgress[unitNum] = { ...record.units[unitNum], progress };
    totalDone += progress.done;
    totalAll += progress.total;
  }

  res.json({
    subject: record.subject,
    units: unitsWithProgress,
    overallProgress: {
      done: totalDone,
      total: totalAll,
      pct: totalAll ? Math.round((totalDone / totalAll) * 100) : 0
    }
  });
});

/**
 * GET /api/lesson-data/staff/:staffId
 * HOD/Principal: view any staff member's subject data + progress.
 */
router.get('/staff/:staffId', requireAuth, requireRole('hod', 'principal'), (req, res) => {
  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.params.staffId);
  if (!record) return res.status(404).json({ error: 'No lesson plan data found for that staff member.' });

  const unitsWithProgress = {};
  let totalDone = 0, totalAll = 0;
  for (const unitNum in record.units) {
    const progress = computeUnitProgress(record.units[unitNum]);
    unitsWithProgress[unitNum] = { ...record.units[unitNum], progress };
    totalDone += progress.done;
    totalAll += progress.total;
  }

  const user = db.findUserById(req.params.staffId);

  res.json({
    staff: { id: user.id, name: user.name, designation: user.designation },
    subject: record.subject,
    units: unitsWithProgress,
    overallProgress: {
      done: totalDone,
      total: totalAll,
      pct: totalAll ? Math.round((totalDone / totalAll) * 100) : 0
    }
  });
});

/**
 * GET /api/lesson-data/staff-list
 * HOD/Principal: directory of staff with id/name/subject, for dropdowns.
 */
router.get('/staff-list', requireAuth, requireRole('hod', 'principal'), (req, res) => {
  const users = db.getUsers().filter(u => u.role === 'staff');
  res.json(users.map(u => ({ id: u.id, name: u.name, subject: u.subject, designation: u.designation })));
});

/**
 * PUT /api/lesson-data/theory/:rowId
 * Staff only, and only on their own rows. body: { field, value }
 */
router.put('/theory/:rowId', requireAuth, requireRole('staff'), (req, res) => {
  const { field, value } = req.body || {};
  const allowedFields = ['date', 'topic', 'executionDate', 'deviationReason', 'resources'];
  if (!allowedFields.includes(field)) {
    return res.status(400).json({ error: `Field "${field}" cannot be updated this way.` });
  }

  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.user.id);
  if (!record) return res.status(404).json({ error: 'Lesson data not found.' });

  for (const unitNum in record.units) {
    const row = record.units[unitNum].theoryRows.find(r => r.id === req.params.rowId);
    if (row) {
      row[field] = value;
      db.saveLessonData(data);
      return res.json({ success: true, row });
    }
  }
  res.status(404).json({ error: 'Row not found.' });
});

/**
 * POST /api/lesson-data/theory/:rowId/toggle-complete
 * Marks a theory row complete. Server enforces the same rule as before:
 * if there's an unexplained execution-date deviation, it must be explained
 * first.
 */
router.post('/theory/:rowId/toggle-complete', requireAuth, requireRole('staff'), (req, res) => {
  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.user.id);
  if (!record) return res.status(404).json({ error: 'Lesson data not found.' });

  for (const unitNum in record.units) {
    const row = record.units[unitNum].theoryRows.find(r => r.id === req.params.rowId);
    if (row) {
      if (!row.completed) {
        const hasDeviation = row.executionDate && row.date !== row.executionDate;
        const hasReason = row.deviationReason && row.deviationReason.trim() !== '';
        if (hasDeviation && !hasReason) {
          return res.status(400).json({
            error: 'A deviation reason is required before this item can be marked complete.'
          });
        }
        row.completed = true;
        if (!row.executionDate) row.executionDate = new Date().toISOString().slice(0, 10);
      } else {
        row.completed = false;
      }
      db.saveLessonData(data);
      return res.json({ success: true, row });
    }
  }
  res.status(404).json({ error: 'Row not found.' });
});

/**
 * PUT /api/lesson-data/pedagogy/:rowId
 * body: { field, value } — field is "method" or "notes". Image uploads use
 * the dedicated /pedagogy/:rowId/image endpoint below.
 */
router.put('/pedagogy/:rowId', requireAuth, requireRole('staff'), (req, res) => {
  const { field, value } = req.body || {};
  const allowedFields = ['method', 'notes'];
  if (!allowedFields.includes(field)) {
    return res.status(400).json({ error: `Field "${field}" cannot be updated this way.` });
  }

  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.user.id);
  if (!record) return res.status(404).json({ error: 'Lesson data not found.' });

  for (const unitNum in record.units) {
    const row = record.units[unitNum].pedagogyRows.find(r => r.id === req.params.rowId);
    if (row) {
      row[field] = value;
      db.saveLessonData(data);
      return res.json({ success: true, row });
    }
  }
  res.status(404).json({ error: 'Row not found.' });
});

/**
 * PUT /api/lesson-data/lab/:rowId
 * body: { field, value } — field is "exercise" or "date".
 */
router.put('/lab/:rowId', requireAuth, requireRole('staff'), (req, res) => {
  const { field, value } = req.body || {};
  const allowedFields = ['exercise', 'date'];
  if (!allowedFields.includes(field)) {
    return res.status(400).json({ error: `Field "${field}" cannot be updated this way.` });
  }

  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.user.id);
  if (!record) return res.status(404).json({ error: 'Lesson data not found.' });

  for (const unitNum in record.units) {
    const row = record.units[unitNum].labRows.find(r => r.id === req.params.rowId);
    if (row) {
      row[field] = value;
      db.saveLessonData(data);
      return res.json({ success: true, row });
    }
  }
  res.status(404).json({ error: 'Row not found.' });
});

/**
 * POST /api/lesson-data/lab/:rowId/toggle-complete
 */
router.post('/lab/:rowId/toggle-complete', requireAuth, requireRole('staff'), (req, res) => {
  const data = db.getLessonData();
  const record = getStaffSubjectRecord(data, req.user.id);
  if (!record) return res.status(404).json({ error: 'Lesson data not found.' });

  for (const unitNum in record.units) {
    const row = record.units[unitNum].labRows.find(r => r.id === req.params.rowId);
    if (row) {
      row.completed = !row.completed;
      db.saveLessonData(data);
      return res.json({ success: true, row });
    }
  }
  res.status(404).json({ error: 'Row not found.' });
});

/**
 * GET /api/lesson-data/deviations
 * HOD/Principal: aggregate deviation report across all staff, with optional
 * filters: ?staffId=&from=YYYY-MM-DD&to=YYYY-MM-DD
 */
router.get('/deviations', requireAuth, requireRole('hod', 'principal'), (req, res) => {
  const { staffId, from, to } = req.query;
  const data = db.getLessonData();
  const users = db.getUsers().filter(u => u.role === 'staff' && (!staffId || u.id === staffId));

  const deviations = [];
  users.forEach(user => {
    const record = getStaffSubjectRecord(data, user.id);
    if (!record) return;
    for (const unitNum in record.units) {
      record.units[unitNum].theoryRows.forEach(row => {
        if (row.executionDate && row.date !== row.executionDate) {
          if (from && row.executionDate < from) return;
          if (to && row.executionDate > to) return;
          deviations.push({
            staffId: user.id,
            staff: user.name,
            subject: record.subject,
            unit: Number(unitNum),
            topic: row.topic,
            planned: row.date,
            executed: row.executionDate,
            reason: row.deviationReason || 'Not provided',
            completed: row.completed
          });
        }
      });
    }
  });

  const resolved = deviations.filter(d => d.reason !== 'Not provided').length;
  res.json({
    deviations,
    summary: { total: deviations.length, resolved, unresolved: deviations.length - resolved }
  });
});

module.exports = router;
