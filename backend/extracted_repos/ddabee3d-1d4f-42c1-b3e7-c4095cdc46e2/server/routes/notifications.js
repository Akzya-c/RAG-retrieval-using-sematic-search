const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

/**
 * GET /api/notifications
 * Returns notifications addressed to "all" or to the current user.
 */
router.get('/', requireAuth, (req, res) => {
  const all = db.getNotifications();
  const mine = all.filter(n => n.to === 'all' || n.to === req.user.id);
  mine.sort((a, b) => b.id - a.id);
  res.json(mine);
});

/**
 * POST /api/notifications
 * HOD/Principal only. body: { to, type, message, meetingTime?, meetingLink?, deadlineDate? }
 */
router.post('/', requireAuth, requireRole('hod', 'principal'), (req, res) => {
  const { to, type, message, meetingTime, meetingLink, deadlineDate } = req.body || {};

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Notification message cannot be empty.' });
  }
  if (!['all', ...db.getUsers().filter(u => u.role === 'staff').map(u => u.id)].includes(to)) {
    return res.status(400).json({ error: 'Invalid recipient.' });
  }

  const notif = {
    id: Date.now(),
    to,
    type: type || 'alert',
    message: message.trim(),
    date: new Date().toISOString(),
    read: false,
    sentBy: req.user.id
  };
  if (type === 'meeting') {
    notif.meetingTime = meetingTime || null;
    notif.meetingLink = meetingLink || null;
  }
  if (type === 'deadline') {
    notif.deadlineDate = deadlineDate || null;
  }

  const all = db.getNotifications();
  all.push(notif);
  db.saveNotifications(all);

  res.json({ success: true, notification: notif });
});

/**
 * POST /api/notifications/:id/read
 */
router.post('/:id/read', requireAuth, (req, res) => {
  const all = db.getNotifications();
  const notif = all.find(n => n.id === Number(req.params.id));
  if (!notif) return res.status(404).json({ error: 'Notification not found.' });
  if (notif.to !== 'all' && notif.to !== req.user.id) {
    return res.status(403).json({ error: 'This notification is not addressed to you.' });
  }
  notif.read = true;
  db.saveNotifications(all);
  res.json({ success: true });
});

/**
 * POST /api/notifications/mark-all-read
 */
router.post('/mark-all-read', requireAuth, (req, res) => {
  const all = db.getNotifications();
  all.forEach(n => {
    if (n.to === 'all' || n.to === req.user.id) n.read = true;
  });
  db.saveNotifications(all);
  res.json({ success: true });
});

module.exports = router;
