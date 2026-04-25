const express = require('express');
const router = express.Router();

// Import the new addPatientRecord function
const { 
  getAllDoctors, 
  bookAppointment, 
  getMyAppointments, 
  updateAppointmentStatus,
  addPatientRecord 
} = require('../controllers/doctorController');

const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/list', getAllDoctors);
router.post('/book', authMiddleware, bookAppointment);
router.get('/my-appointments', authMiddleware, getMyAppointments);
router.post('/update-status', authMiddleware, updateAppointmentStatus);

// NEW: Route for Doctors to write prescriptions
router.post('/patient-record', authMiddleware, upload.single('file'), addPatientRecord);

module.exports = router;