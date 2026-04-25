const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 1. Register User
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, isDoctor, specialization } = req.body;
    
    if (!name || !email || !password) return res.status(400).json({ message: 'Please enter all fields' });

    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = new User({ 
      name, 
      email, 
      password: hashedPassword, 
      isDoctor: isDoctor || false, 
      specialization: isDoctor ? specialization : null 
    });

    await user.save();
    res.status(201).json({ message: 'Account created successfully!' });
  } catch (error) {
    next(error);
  }
};

// 2. Login User
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid Email or Password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid Email or Password' });

    const token = jwt.sign({ id: user._id, name: user.name, isDoctor: user.isDoctor, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.json({ token, user: { id: user._id, name: user.name, isDoctor: user.isDoctor, isAdmin: user.isAdmin, email: user.email, specialization: user.specialization } });
  } catch (error) {
    next(error);
  }
};

// 3. Update Profile
exports.updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    if (user.isDoctor) {
      user.specialization = req.body.specialization || user.specialization;
      if (req.body.bio !== undefined) user.bio = req.body.bio;
      if (req.body.availableDays !== undefined) user.availableDays = req.body.availableDays;
      if (req.body.workingHours !== undefined) user.workingHours = req.body.workingHours;
    }

    const updatedUser = await user.save();
    res.json({ id: updatedUser._id, name: updatedUser.name, email: updatedUser.email, isDoctor: updatedUser.isDoctor, specialization: updatedUser.specialization, bio: updatedUser.bio, availableDays: updatedUser.availableDays, workingHours: updatedUser.workingHours });
  } catch (error) {
    next(error);
  }
};

// 4. Change Password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Incorrect current password' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    await user.save();
    res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

// Social Login (Google / Facebook)
exports.socialLogin = async (req, res, next) => {
  try {
    const { name, email, profilePic } = req.body;
    
    // 1. Check if user already exists
    let user = await User.findOne({ email });

    // 2. If they don't exist, create a new Patient account automatically
    if (!user) {
      // Generate a random secure password since they use Google
      const randomPassword = Math.random().toString(36).slice(-8);
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);

      user = new User({
        name,
        email,
        password: hashedPassword,
        isDoctor: false, // Default to Patient
        profilePic: profilePic || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"
      });
      await user.save();
    }

    // 3. Log them in and give them a token
    const token = jwt.sign(
      { id: user._id, name: user.name, isDoctor: user.isDoctor }, 
      process.env.JWT_SECRET, 
      { expiresIn: '1d' }
    );

    res.json({ token, user: { id: user._id, name: user.name, isDoctor: user.isDoctor, email: user.email, profilePic: user.profilePic } });
  } catch (error) {
    next(error);
  }
};

// --- NEW: Add Medical Record ---
exports.addMedicalRecord = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

    user.medicalHistory.push({
      ...req.body,
      fileUrl
    });
    const updatedUser = await user.save();
    
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};

// --- NEW: Delete Medical Record ---
exports.deleteMedicalRecord = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Remove the record with the matching ID
    user.medicalHistory = user.medicalHistory.filter(record => record._id.toString() !== req.params.id);
    const updatedUser = await user.save();

    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};