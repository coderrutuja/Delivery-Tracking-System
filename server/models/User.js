const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user'], default: 'user' }
  },
  { timestamps: true }
);

// Index for sorting/filtering by created date
userSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', userSchema);
