const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

// Middleware to check if user is admin
const adminAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.isAdmin !== true) {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @route   GET /api/admin/stats
// @desc    Get dashboard statistics
// @access  Private/Admin
router.get('/stats', auth, adminAuth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ isDoctor: false, isAdmin: false });
    const totalDoctors = await User.countDocuments({ isDoctor: true });
    const totalAppointments = await Appointment.countDocuments();
    
    // Calculate total revenue (assuming stripe payments succeed)
    const paidAppointments = await Appointment.find({ paymentStatus: 'paid' }).populate('doctorId', 'fees');
    const totalRevenue = paidAppointments.reduce((sum, appt) => sum + (appt.doctorId?.fees || 0), 0);

    res.json({
      totalUsers,
      totalDoctors,
      totalAppointments,
      totalRevenue
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch admin stats' });
  }
});

// @route   GET /api/admin/doctors
// @desc    Get all doctors (for verification table)
// @access  Private/Admin
router.get('/doctors', auth, adminAuth, async (req, res) => {
  try {
    const doctors = await User.find({ isDoctor: true }).select('-password');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch doctors' });
  }
});

// @route   PUT /api/admin/verify-doctor/:id
// @desc    Toggle doctor verification status
// @access  Private/Admin
router.put('/verify-doctor/:id', auth, adminAuth, async (req, res) => {
  try {
    const doctor = await User.findById(req.params.id);
    if (!doctor || !doctor.isDoctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    doctor.isVerified = !doctor.isVerified;
    await doctor.save();
    
    res.json({ success: true, isVerified: doctor.isVerified, message: `Doctor ${doctor.isVerified ? 'verified' : 'unverified'} successfully.` });
  } catch (error) {
    res.status(500).json({ message: 'Error updating doctor status' });
  }
});

module.exports = router;
