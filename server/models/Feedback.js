const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['GENERAL', 'NO_SHOW'], default: 'GENERAL' },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    farmerName: { type: String, default: 'User' },
    userRole: { type: String, default: 'FARMER' },
    rating: { type: Number, default: 5 },
    // Fields for Worker No-Show Reports
    workerName: { type: String, default: '' },
    workerPhone: { type: String, default: '' },
    workerIdCode: { type: String, default: '' },
    jobTitle: { type: String, default: '' },
    // Shared message / comment field
    reason: { type: String, required: true },
    status: { type: String, enum: ['OPEN', 'RESOLVED'], default: 'OPEN' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);