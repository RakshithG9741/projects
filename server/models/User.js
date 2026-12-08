const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    role: { type: String, enum: ['FARMER', 'WORKER', 'ADMIN'], default: 'FARMER' },
    location: { type: String, default: 'Mangaluru' },
    skills: [{ type: String }],
    // Unique Worker Identification Number (e.g., KSW-4821)
    workerIdCode: { type: String, unique: true, sparse: true },
    // Approval & Suspension Management
    isApproved: {
      type: Boolean,
      default: function () {
        return this.role !== 'WORKER';
      }
    },
    suspendedUntil: { type: Date, default: null },
    suspensionReason: { type: String, default: '' },
    adminMessages: [
      {
        message: { type: String, required: true },
        type: { type: String, default: 'INFO' }, // 'INFO' | 'SUSPENSION'
        sentAt: { type: Date, default: Date.now },
        isRead: { type: Boolean, default: false }
      }
    ],
    // Farmer & Worker Stats
    creditScore: { type: Number, default: 100 },
    workersEmployed: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    rating: { type: Number, default: 4.8 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);