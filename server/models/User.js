const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isDoctor: { type: Boolean, default: false },
  profilePic: { type: String, default: "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png" },
  specialization: { type: String, default: 'General Physician' },
  location: { type: String, default: 'New York, NY' },
  fees: { type: Number, default: 50 },
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 120 },
  
  // NEW: Array to hold patient medical history
  medicalHistory: [{
    condition: String,
    medication: String,
    date: String,
    notes: String,
    fileUrl: String // File attachment URL
  }],
  
  // PHASE 2: DOCTOR PROFILE & AVAILABILITY
  bio: { type: String, default: 'Passionate about providing the best healthcare.' },
  availableDays: { type: [String], default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
  workingHours: { type: String, default: '09:00 AM - 05:00 PM' },
  isVerified: { type: Boolean, default: true }, // Auto verified for dev, admin can toggle later
  
  // PHASE 3: ADMIN
  isAdmin: { type: Boolean, default: false },
  
  // PHASE 6: GEOLOCATION
  // Store lat/lng for map display
  coordinates: {
    lat: { type: Number, default: 40.7128 }, // Default NY
    lng: { type: Number, default: -74.0060 }
  }
});

module.exports = mongoose.model('User', userSchema);