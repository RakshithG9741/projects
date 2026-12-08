const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  workerName: { type: String, required: true },
  workerPhone: { type: String, default: '' },
  workerLocation: { type: String, default: '' },
  workerSkills: { type: String, default: '' },
  arrivalInfo: { type: String, default: '' },
  jobTitle: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);