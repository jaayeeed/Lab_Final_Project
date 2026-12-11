// MEMBER 2 - F4: Election listing (Upcoming / Running / Closed, computed on the server)
const express = require('express');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const { electionStatus } = require('../utils/status');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireLogin, async (req, res, next) => {
  try {
    const elections = await Election.find().sort({ startAt: 1 }).lean();
    const rows = await Candidate.aggregate([
      { $match: { election: { $in: elections.map((e) => e._id) } } },
      { $group: { _id: '$election', n: { $sum: 1 } } },
    ]);
    const counts = new Map(rows.map((r) => [r._id.toString(), r.n]));
    const votedIds = new Set(
      (await Vote.find({ user: req.user._id }).select('election').lean()).map((v) => v.election.toString())
    );

    const now = new Date();
    const groups = { upcoming: [], running: [], closed: [] };
    for (const e of elections) {
      e.candidateCount = counts.get(e._id.toString()) || 0;
      e.status = electionStatus(e, e.candidateCount, now);
      e.hasVoted = votedIds.has(e._id.toString());
      (e.status === 'cancelled' ? groups.closed : groups[e.status]).push(e);
    }
    groups.closed.reverse();
    res.render('elections/index', { title: 'Elections', groups, now });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
