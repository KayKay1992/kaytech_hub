const express = require('express');
const { subscribe } = require('../controllers/newsletterController');
const { checkHoneypot } = require('../middleware/honeypot');
const { newsletterLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Rate limit first, then the honeypot (filled honeypot → silent fake success,
// same as every other public form, so bots learn nothing).
router.post('/subscribe', newsletterLimiter, checkHoneypot(), subscribe);

module.exports = router;
