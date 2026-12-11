// SHARED SKELETON (stub login) + MEMBER 1 - F2 (real session with 20-minute expiry).
// The ONE place where the stub is replaced by real login: set AUTH_MODE in .env.
//   AUTH_MODE=stub -> hard-coded user (STUB_USER_EMAIL) or the X-User-Id header
//   AUTH_MODE=real -> logged-in user from the session
const mongoose = require('mongoose');
const User = require('../models/User');

const SESSION_MS = (Number(process.env.SESSION_MINUTES) || 20) * 60 * 1000;

async function stubUser(req) {
  const headerId = req.get('x-user-id');
  return headerId && mongoose.isValidObjectId(headerId)
    ? User.findById(headerId)
    : User.findOne({ email: process.env.STUB_USER_EMAIL || 'voter1@club.test' });
}

async function sessionUser(req) {
  if (!req.session.userId) return null;
  if (Date.now() - req.session.loginAt > SESSION_MS) {
    // Expired after 20 minutes: log out; the login page explains why.
    req.session.userId = null;
    req.session.role = null;
    req.session.expired = true;
    return null;
  }
  return User.findById(req.session.userId);
}

module.exports = async function currentUser(req, res, next) {
  try {
    const stub = process.env.AUTH_MODE === 'stub';
    req.user = stub ? await stubUser(req) : await sessionUser(req);
    res.locals.currentUser = req.user;
    res.locals.authMode = stub ? 'stub' : 'real';
    next();
  } catch (err) {
    next(err);
  }
};
