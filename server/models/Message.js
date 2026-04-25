const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  chatId: { type: String, required: true }, // The room ID (e.g., appointmentId)
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  text: { type: String, required: true },
  time: { type: String, required: true }, // Formatted time string, e.g., '10:42 AM'
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
