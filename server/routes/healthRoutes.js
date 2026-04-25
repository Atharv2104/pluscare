const express = require('express');
const router = express.Router();
const HealthMetric = require('../models/HealthMetric');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, async (req, res) => {
  try {
    const { date, steps, heartRate, sleepHours } = req.body;
    let metric = await HealthMetric.findOne({ userId: req.user.id, date });
    if (metric) {
      metric.steps = steps || metric.steps;
      metric.heartRate = heartRate || metric.heartRate;
      metric.sleepHours = sleepHours || metric.sleepHours;
      await metric.save();
    } else {
      metric = await HealthMetric.create({
        userId: req.user.id,
        date, steps, heartRate, sleepHours
      });
    }
    res.status(201).json(metric);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    // Return metrics for the logged-in user, sorted by date ascending
    const metrics = await HealthMetric.find({ userId: req.user.id }).sort({ date: 1 }).limit(30);
    res.json(metrics);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
