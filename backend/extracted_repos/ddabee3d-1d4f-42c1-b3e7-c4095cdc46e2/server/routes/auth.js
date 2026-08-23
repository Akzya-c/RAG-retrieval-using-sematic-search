const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

/**
 * POST /api/auth/login
 * body: { userId, password }
 * Looks up the user by id and checks the plain-text password on file.
 * On success, issues a session token the frontend stores and sends back
 * as "Authorization: Bearer <token>" on every subsequent request.
 */
router.post('/login', (req, res) => {
  const { userId, password } = req.body || {};

  if (!userId || !password) {
    return res.status(400).json({ error: 'Please provide both a user and a password.' });
  }

  const user = db.findUserById(userId);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Incorrect username or password.' });
  }

  const token = db.createSession(user.id);

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      subject: user.subject,
      designation: user.designation
    }
  });
});

/**
 * POST /api/auth/logout
 * Invalidates the current session token.
 */
router.post('/logout', requireAuth, (req, res) => {
  db.destroySession(req.token);
  res.json({ success: true });
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user (used to restore a session on
 * page reload, since the token is held client-side).
 */
router.get('/me', requireAuth, (req, res) => {
  const { id, name, role, subject, designation } = req.user;
  res.json({ id, name, role, subject, designation });
});

/**
 * POST /api/auth/change-password
 * body: { currentPassword, newPassword }
 * Lets a logged-in user change their own password.
 */
router.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current and new password are required.' });
  }
  if (req.user.password !== currentPassword) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  if (newPassword.length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters.' });
  }

  const users = db.getUsers();
  const target = users.find(u => u.id === req.user.id);
  target.password = newPassword;
  db.saveUsers(users);

  res.json({ success: true });
});

module.exports = router;
