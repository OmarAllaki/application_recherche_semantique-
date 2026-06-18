const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const docController = require('../controllers/documentController');

router.post('/documents', upload, docController.uploadDocument);

module.exports = router;