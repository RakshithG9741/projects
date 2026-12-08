const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  cropType: { type: String, required: true },
  workersNeeded: { type: Number, required: true },
  dailyWage: { type: Number, required: true },
  startDate: { type: Date, required: true },
  durationDays: { type: Number, default: 1 },
  locationName: { type: String, required: true },
  notes: { type: String, default: '' },
  coordinates: {
    lat: { type: Number, default: 12.9141 },
    lng: { type: Number, default: 74.8560 }
  },
  status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'COMPLETED'], default: 'OPEN' },
  creditsEarned: { type: Number, default: 0 },
  acceptedWorkers: [
    {
      workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      arrivalInfo: { type: String, default: 'Arriving on start date at 8:00 AM' },
      acceptedAt: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);