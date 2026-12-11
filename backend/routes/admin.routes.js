// MEMBER 2 - F3: Election management (admin only)
const express = require('express');
const mongoose = require('mongoose');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const { electionStatus } = require('../utils/status');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAdmin);

async function loadElection(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).render('error', { title: 'Not found', message: 'Election not found.' });
    return null;
  }
  const election = await Election.findById(req.params.id);
  if (!election) res.status(404).render('error', { title: 'Not found', message: 'Election not found.' });
  return election;
}

router.get('/', async (req, res, next) => {
  try {
    const elections = await Election.find().sort({ startAt: -1 }).lean();
    const rows = await Candidate.aggregate([{ $group: { _id: '$election', n: { $sum: 1 } } }]);
    const counts = new Map(rows.map((r) => [r._id.toString(), r.n]));
    const voteRows = await Vote.aggregate([{ $group: { _id: '$election', n: { $sum: 1 } } }]);
    const votes = new Map(voteRows.map((r) => [r._id.toString(), r.n]));
    for (const e of elections) {
      e.candidateCount = counts.get(e._id.toString()) || 0;
      e.voteCount = votes.get(e._id.toString()) || 0;
      e.status = electionStatus(e, e.candidateCount);
    }
    res.render('admin/index', { title: 'Admin dashboard', elections });
  } catch (err) {
    next(err);
  }
});

router.get('/elections/new', (req, res) => {
  res.render('admin/new', { title: 'New election', errors: [], values: {} });
});

router.post('/elections', async (req, res, next) => {
  const title = (req.body.title || '').trim();
  const startAt = new Date(req.body.startAt);
  const endAt = new Date(req.body.endAt);
  const values = { title, startAt: req.body.startAt, endAt: req.body.endAt };
  const errors = [];

  if (!title) errors.push('Title is required.');
  if (isNaN(startAt)) errors.push('Start time is required.');
  if (isNaN(endAt)) errors.push('End time is required.');
  if (!isNaN(startAt) && startAt <= new Date()) errors.push('Start time must be in the future (candidates are added before it starts).');
  if (!isNaN(startAt) && !isNaN(endAt) && endAt <= startAt) errors.push('End time must be after start time.');
  if (errors.length) return res.status(400).render('admin/new', { title: 'New election', errors, values });

  try {
    const election = await Election.create({ title, startAt, endAt, createdBy: req.user._id });
    req.flash('success', 'Election created. Add at least 2 candidates before it starts.');
    res.redirect(`/admin/elections/${election._id}`);
  } catch (err) {
    next(err);
  }
});

router.get('/elections/:id', async (req, res, next) => {
  try {
    const election = await loadElection(req, res);
    if (!election) return;
    const candidates = await Candidate.find({ election: election._id }).sort({ createdAt: 1 }).lean();
    const status = electionStatus(election, candidates.length);
    res.render('admin/manage', { title: election.title, election, candidates, status, errors: [] });
  } catch (err) {
    next(err);
  }
});

// Candidates can be added only BEFORE the election starts
router.post('/elections/:id/candidates', async (req, res, next) => {
  try {
    const election = await loadElection(req, res);
    if (!election) return;
    if (new Date() >= election.startAt) {
      req.flash('error', 'Candidates can only be added before the election starts.');
      return res.redirect(`/admin/elections/${election._id}`);
    }
    const name = (req.body.name || '').trim();
    const manifesto = (req.body.manifesto || '').trim();
    if (!name) {
      req.flash('error', 'Candidate name is required.');
      return res.redirect(`/admin/elections/${election._id}`);
    }
    await Candidate.create({ election: election._id, name, manifesto });
    req.flash('success', `Candidate "${name}" added.`);
    res.redirect(`/admin/elections/${election._id}`);
  } catch (err) {
    next(err);
  }
});

// Candidates can be removed only BEFORE the election starts
router.post('/elections/:id/candidates/:cid/delete', async (req, res, next) => {
  try {
    const election = await loadElection(req, res);
    if (!election) return;
    if (new Date() >= election.startAt) {
      req.flash('error', 'Candidates can only be removed before the election starts.');
      return res.redirect(`/admin/elections/${election._id}`);
    }
    if (mongoose.isValidObjectId(req.params.cid)) {
      await Candidate.deleteOne({ _id: req.params.cid, election: election._id });
    }
    req.flash('success', 'Candidate removed.');
    res.redirect(`/admin/elections/${election._id}`);
  } catch (err) {
    next(err);
  }
});

router.post('/elections/:id/delete', async (req, res, next) => {
  try {
    const election = await loadElection(req, res);
    if (!election) return;
    if (new Date() >= election.startAt) {
      req.flash('error', 'An election can only be deleted before it starts.');
      return res.redirect(`/admin/elections/${election._id}`);
    }
    await Candidate.deleteMany({ election: election._id });
    await election.deleteOne();
    req.flash('success', 'Election deleted.');
    res.redirect('/admin');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
