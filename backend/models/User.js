const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    studentId: { type: String, required: true, unique: true, match: /^\d{8}$/ },
    passwordHash: { type: String, required: true },
    // Signup always creates "voter". "admin" only comes from the seed script.
    role: { type: String, enum: ['voter', 'admin'], default: 'voter' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
