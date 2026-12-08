const mongoose = require('mongoose');

const rateSchema = new mongoose.Schema({
  category: { type: String, enum: ['CROP', 'FERTILIZER'], required: true },
  name: { type: String, required: true },
  details: { type: String },
  price: { type: Number, required: true },
  unit: { type: String, default: 'Quintal' }
}, { timestamps: true });

module.exports = mongoose.model('Rate', rateSchema);