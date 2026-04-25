const express = require('express');
const router = express.Router();
const { getMessages } = require('../controllers/messageController');

// Define route to get messages by chatId
router.get('/:chatId', getMessages);

module.exports = router;
