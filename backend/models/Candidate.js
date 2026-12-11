const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema(
  {
    election: { type: mongoose.Schema.Types.ObjectId, ref: 'Election', required: true, index: true },
    name: { type: String, required: true, trim: true },
    manifesto: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Candidate', candidateSchema);
