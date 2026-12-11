const mongoose = require('mongoose');

const electionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    startAt: { type: Date, required: true },
    endAt: {
      type: Date,
      required: true,
      validate: {
        validator(v) { return !this.startAt || v > this.startAt; },
        message: 'End time must be after start time',
      },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
// NOTE: status (upcoming/running/closed) is NOT stored - see utils/status.js

module.exports = mongoose.model('Election', electionSchema);
