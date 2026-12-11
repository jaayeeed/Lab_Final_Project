// Shared skeleton: seed script with sample data (1 admin, 3 voters, 3 elections)
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const receipt = () => {
  const h = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `VT-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`;
};

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany({}), Election.deleteMany({}), Candidate.deleteMany({}), Vote.deleteMany({})]);
  await Promise.all([User.syncIndexes(), Vote.syncIndexes()]);

  const adminHash = await bcrypt.hash('Admin@1234', 10);
  const voterHash = await bcrypt.hash('Voter@1234', 10);

  const admin = await User.create({ name: 'Club Admin', email: 'admin@club.test', studentId: '00000001', passwordHash: adminHash, role: 'admin' });
  const [v1, v2, v3] = await User.create([
    { name: 'Rahim Uddin', email: 'voter1@club.test', studentId: '24135001', passwordHash: voterHash },
    { name: 'Karim Hasan', email: 'voter2@club.test', studentId: '24135002', passwordHash: voterHash },
    { name: 'Nusrat Jahan', email: 'voter3@club.test', studentId: '24135003', passwordHash: voterHash },
  ]);

  const now = Date.now();
  const [upcoming, running, closed] = await Election.create([
    { title: 'Club President 2027', startAt: new Date(now + 2 * DAY), endAt: new Date(now + 3 * DAY), createdBy: admin._id },
    { title: 'General Secretary Election', startAt: new Date(now - HOUR), endAt: new Date(now + DAY), createdBy: admin._id },
    { title: 'Treasurer Election 2026', startAt: new Date(now - 3 * DAY), endAt: new Date(now - DAY), createdBy: admin._id },
  ]);

  await Candidate.create([
    { election: upcoming._id, name: 'Tanvir Ahmed', manifesto: 'More workshops and hackathons every semester.' },
    { election: upcoming._id, name: 'Sadia Islam', manifesto: 'Industry mentorship program for every member.' },
  ]);
  const runCands = await Candidate.create([
    { election: running._id, name: 'Mehedi Hasan', manifesto: 'Transparent budget reports every month.' },
    { election: running._id, name: 'Farhana Akter', manifesto: 'Weekly coding sessions for juniors.' },
    { election: running._id, name: 'Arif Chowdhury', manifesto: 'Better communication through one club portal.' },
  ]);
  const closedCands = await Candidate.create([
    { election: closed._id, name: 'Jannat Ferdous', manifesto: 'Fund more inter-university contests.' },
    { election: closed._id, name: 'Imran Kabir', manifesto: 'Sponsorship drive for club events.' },
  ]);

  await Vote.create([
    { election: running._id, user: v2._id, candidate: runCands[1]._id, receiptCode: receipt(), votedAt: new Date(now - 30 * 60 * 1000) },
    { election: closed._id, user: v1._id, candidate: closedCands[0]._id, receiptCode: receipt(), votedAt: new Date(now - 2 * DAY) },
    { election: closed._id, user: v2._id, candidate: closedCands[0]._id, receiptCode: receipt(), votedAt: new Date(now - 2 * DAY) },
    { election: closed._id, user: v3._id, candidate: closedCands[1]._id, receiptCode: receipt(), votedAt: new Date(now - 2 * DAY) },
  ]);

  console.log('\nSeed complete. Accounts:');
  console.log('  admin@club.test   / Admin@1234  (admin)');
  console.log('  voter1@club.test  / Voter@1234  (voter - has NOT voted in the running election)');
  console.log('  voter2@club.test  / Voter@1234  (voter - already voted in the running election)');
  console.log('  voter3@club.test  / Voter@1234  (voter)');
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
