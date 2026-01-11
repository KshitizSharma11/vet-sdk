const express = require('express');
const router = express.Router();
const { handleChat, getHistory } = require('../controllers/chatController');

router.post('/', handleChat);
router.get('/history/:sessionId', getHistory);

module.exports = router;
