const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  election: { type: mongoose.Schema.Types.ObjectId, ref: 'Election', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  receiptCode: { type: String, required: true, unique: true },
  votedAt: { type: Date, default: Date.now },
});

// One vote per user per election - enforced by the database itself.
voteSchema.index({ election: 1, user: 1 }, { unique: true });

// A vote can never be changed after it is cast.
const blocked = ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace'];
blocked.forEach((op) =>
  voteSchema.pre(op, function (next) { next(new Error('Votes cannot be changed after they are cast')); })
);
voteSchema.pre('save', function (next) {
  if (!this.isNew) return next(new Error('Votes cannot be changed after they are cast'));
  next();
});

module.exports = mongoose.model('Vote', voteSchema);
