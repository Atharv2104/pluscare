const User = require('../models/User');
const Appointment = require('../models/Appointment');


// 1. Get All Doctors
exports.getAllDoctors = async (req, res) => {
  try {
    // Find all users where isDoctor is true
    const doctors = await User.find({ isDoctor: true }).select('-password');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// 2. Book Appointment
exports.bookAppointment = async (req, res) => {
  try {
    const { doctorId, doctorName, date, time } = req.body;
    
    // Check if user is booking with themselves (optional check)
    if (req.user.id === doctorId) {
      return res.status(400).json({ message: 'You cannot book an appointment with yourself' });
    }

    const newAppointment = new Appointment({
      userId: req.user.id,
      userName: req.user.name,
      doctorId,
      doctorName,
      date,
      time
    });

    await newAppointment.save();
    res.status(200).json({ message: 'Appointment booked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// 3. Get User's Appointments (For Dashboard)
exports.getMyAppointments = async (req, res) => {
  try {
    const { id, isDoctor } = req.user;
    let appointments;

    if (isDoctor) {
      // If I am a doctor, show me who booked ME
      appointments = await Appointment.find({ doctorId: id });
    } else {
      // If I am a patient, show me who I booked
      appointments = await Appointment.find({ userId: id });
    }
    
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};
// 4. Update Appointment Status (Approve / Cancel)
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId, status } = req.body;
    
    // Find the appointment and populate patient and doctor details for email
    const appointment = await Appointment.findById(appointmentId).populate('userId doctorId', 'email name');
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Security Check: Make sure the logged-in doctor actually owns this appointment
    if (appointment.doctorId._id.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to modify this appointment' });
    }

    // Update and save
    appointment.status = status;
    await appointment.save();

    // Send email notification to patient
    const sendEmail = require('../utils/email');
    if (appointment.userId && appointment.userId.email) {
      await sendEmail({
        email: appointment.userId.email,
        subject: `Appointment ${status === 'approved' ? 'Approved' : 'Cancelled'} - PlusCare`,
        message: `Hello ${appointment.userName},\n\nYour appointment with Dr. ${appointment.doctorName} on ${appointment.date} at ${appointment.time} has been ${status}.\n\nLog in to your dashboard for more details.`
      });
    }

    res.status(200).json({ message: `Appointment ${status}`, appointment });
  } catch (error) {
    console.error("Update Status Error:", error);
    res.status(500).json({ message: 'Server Error during status update' });
  }
};


// 5. Add Medical Record to a Patient (For Doctors)
exports.addPatientRecord = async (req, res) => {
  try {
    const { patientId, condition, medication, date, notes } = req.body;
    
    // Find the patient in the database using the ID from the appointment
    const patient = await User.findById(patientId);
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

    // Add the new record to the PATIENT'S medical history array
    patient.medicalHistory.push({
      condition,
      medication,
      date,
      notes,
      fileUrl
    });

    await patient.save();

    // Send email notification to patient
    const sendEmail = require('../utils/email');
    if (patient.email) {
      await sendEmail({
        email: patient.email,
        subject: 'New Prescription Added - PlusCare',
        message: `Hello ${patient.name},\n\nA new prescription has been added to your medical history for ${condition}.\n\nLog in to your dashboard to view the details.`
      });
    }

    res.status(200).json({ message: 'Prescription securely saved to patient file!' });
  } catch (error) {
    console.error("Prescription Error:", error);
    res.status(500).json({ message: 'Server Error while saving patient record' });
  }
};