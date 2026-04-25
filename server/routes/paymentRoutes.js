const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

const stripe = Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');

// Create checkout session
router.post('/create-checkout-session', auth, async (req, res) => {
  try {
    const { doctorId, date, time } = req.body;

    // Get doctor details to know the fee
    const doctor = await User.findById(doctorId);
    if (!doctor || !doctor.isDoctor) return res.status(404).json({ message: 'Doctor not found' });

    // Create an unapproved/unpaid appointment first
    const newAppointment = new Appointment({
      userId: req.user.id,
      doctorId: doctor._id,
      doctorName: doctor.name,
      userName: req.user.name,
      date,
      time,
      status: 'pending',
      paymentStatus: 'pending'
    });

    await newAppointment.save();

    // Create Stripe Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Consultation with Dr. ${doctor.name}`,
              description: `Appointment on ${date} at ${time}`,
            },
            unit_amount: doctor.fees * 100, // Amount in cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `http://localhost:5173/payment-success?session_id={CHECKOUT_SESSION_ID}&appointmentId=${newAppointment._id}`,
      cancel_url: `http://localhost:5173/payment-cancel?appointmentId=${newAppointment._id}`,
      client_reference_id: newAppointment._id.toString(),
      metadata: {
        appointmentId: newAppointment._id.toString()
      }
    });

    res.json({ id: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe Session Error:', error);
    res.status(500).json({ message: 'Error creating payment session. Your Stripe API Key might be invalid or missing.' });
  }
});

// Verify session after return
router.post('/verify-session', auth, async (req, res) => {
  try {
    const { sessionId, appointmentId } = req.body;
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const appointment = await Appointment.findById(appointmentId);
      if (appointment) {
        appointment.paymentStatus = 'paid';
        await appointment.save();
        return res.json({ success: true, message: 'Payment verified and appointment updated.' });
      }
    }

    res.status(400).json({ success: false, message: 'Payment not successful or appointment not found.' });
  } catch (error) {
    console.error('Stripe Verify Error:', error);
    res.status(500).json({ message: 'Error verifying payment session' });
  }
});

// Handle cancellation
router.post('/cancel-appointment/:id', auth, async (req, res) => {
  try {
    await Appointment.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Appointment removed after payment cancellation.' });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling appointment' });
  }
});

module.exports = router;
