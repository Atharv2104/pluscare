const Message = require('../models/Message');

// @route   GET /api/messages/:chatId
// @desc    Get all messages for a specific chat room
// @access  Public (for now, will secure later if needed)
exports.getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const messages = await Message.find({ chatId }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Server error while fetching messages' });
  }
};
