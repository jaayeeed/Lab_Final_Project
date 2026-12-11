// MEMBER 1 - F1: Registration and login with roles
const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function startSession(req, user, cb) {
  const returnTo = req.session.returnTo;
  req.session.regenerate((err) => {
    if (err) return cb(err);
    req.session.userId = user._id.toString();
    req.session.role = user.role;
    req.session.loginAt = Date.now();
    cb(null, returnTo);
  });
}

router.get('/register', (req, res) => {
  if (req.user) return res.redirect('/elections');
  res.render('auth/register', { title: 'Register', errors: [], values: {} });
});

router.post('/register', async (req, res, next) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const studentId = (req.body.studentId || '').trim();
  const password = req.body.password || '';
  const values = { name, email, studentId };
  const errors = [];

  if (!name) errors.push('Name is required.');
  if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address.');
  if (!/^\d{8}$/.test(studentId)) errors.push('Student ID must be exactly 8 digits.');
  if (password.length < 8) errors.push('Password must be at least 8 characters.');

  try {
    if (!errors.length) {
      if (await User.exists({ email })) errors.push('This email is already registered.');
      if (await User.exists({ studentId })) errors.push('This student ID is already registered.');
    }
    if (errors.length) return res.status(400).render('auth/register', { title: 'Register', errors, values });

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is always "voter" - any "role" field sent by the form is ignored.
    const user = await User.create({ name, email, studentId, passwordHash, role: 'voter' });

    startSession(req, user, (err) => {
      if (err) return next(err);
      req.flash('success', `Welcome, ${user.name}! Your voter account is ready.`);
      res.redirect('/elections');
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).render('auth/register', {
        title: 'Register', errors: ['Email or student ID is already registered.'], values,
      });
    }
    next(err);
  }
});

router.get('/login', (req, res) => {
  if (req.user) return res.redirect('/elections');
  const expired = req.session.expired;
  delete req.session.expired;
  res.render('auth/login', { title: 'Login', error: null, expired, values: {} });
});

router.post('/login', async (req, res, next) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  try {
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).render('auth/login', {
        title: 'Login', error: 'Invalid email or password.', expired: false, values: { email },
      });
    }
    startSession(req, user, (err, returnTo) => {
      if (err) return next(err);
      res.redirect(returnTo || (user.role === 'admin' ? '/admin' : '/elections'));
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.redirect('/login');
  });
});

module.exports = router;
