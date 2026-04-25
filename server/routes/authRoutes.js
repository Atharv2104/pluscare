const express = require('express');
const router = express.Router();
const { register, login, updateProfile, changePassword, socialLogin, addMedicalRecord, deleteMedicalRecord } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/social-login', socialLogin);
router.put('/profile', authMiddleware, updateProfile);
router.put('/password', authMiddleware, changePassword);

// NEW ROUTES FOR MEDICAL HISTORY
router.post('/medical-history', authMiddleware, upload.single('file'), addMedicalRecord);
router.delete('/medical-history/:id', authMiddleware, deleteMedicalRecord);

module.exports = router;