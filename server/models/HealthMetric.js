const mongoose = require('mongoose');

const healthMetricSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  steps: { type: Number, default: 0 },
  heartRate: { type: Number, default: 0 },
  sleepHours: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('HealthMetric', healthMetricSchema);
