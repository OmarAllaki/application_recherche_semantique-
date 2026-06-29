const { body, validationResult } = require('express-validator');

exports.validateUpload = [
  body('title').optional().isString().trim().isLength({ max: 255 }),
  body('description').optional().isString().trim(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

exports.validateSearch = [
  body('query').isString().trim().isLength({ min: 1, max: 500 }),
  body('limit').optional().isInt({ min: 1, max: 100 }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

exports.validateAsk = [
  body('question').isString().trim().isLength({ min: 1, max: 500 }),
  body('limit').optional().isInt({ min: 1, max: 50 }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];