const express = require('express');
const authMiddleware = require('../middleware/auth');
const {
  uploadDocument,
  getDocuments,
  getDocument,
  updateDocument,
  deleteDocument,
  reindexDocument
} = require('../controllers/documentController');
const { semanticSearch, exactSearch } = require('../controllers/searchController');
const { askQuestion } = require('../controllers/askController');

const router = express.Router();

router.use(authMiddleware);

router.post('/upload', uploadDocument);
router.get('/', getDocuments);
router.get('/:id', getDocument);
router.put('/:id', updateDocument);
router.delete('/:id', deleteDocument);
router.post('/:id/reindex', reindexDocument);

router.post('/search', semanticSearch);
router.post('/search/exact', exactSearch);
router.post('/ask', askQuestion);

module.exports = router;