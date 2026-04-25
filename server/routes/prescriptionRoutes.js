const express = require('express');
const router = express.Router();
const Prescription = require('../models/Prescription');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, async (req, res) => {
  try {
    if (!req.user.isDoctor) {
      return res.status(403).json({ message: 'Only doctors can write prescriptions' });
    }
    const { patientId, condition, medications, notes, date } = req.body;
    const patient = await User.findById(patientId);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    
    const prescription = await Prescription.create({
      doctorId: req.user.id,
      patientId,
      doctorName: req.user.name,
      patientName: patient.name,
      condition, medications, notes, date
    });
    
    // Also save simple summary to the patient's medical history for backwards compatibility
    patient.medicalHistory.push({
      condition,
      medication: medications.map(m => `${m.name} (${m.dosage})`).join(', '),
      date,
      notes: notes ? (notes + ' (See Prescriptions tab)') : '(See Prescriptions tab)'
    });
    await patient.save();

    res.status(201).json(prescription);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

router.get('/my-prescriptions', protect, async (req, res) => {
  try {
    // If patient, fetch by patientId; if doctor, fetch by doctorId
    const query = req.user.isDoctor ? { doctorId: req.user.id } : { patientId: req.user.id };
    const prescriptions = await Prescription.find(query).sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
