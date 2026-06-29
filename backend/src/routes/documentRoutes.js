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
const { documentSearch, semanticSearch, exactSearch } = require('../controllers/searchController');
const {
  askQuestion,
  getSuggestions,
  saveConversation,
  getConversations,
  deleteConversation,
  updateConversationTitle
} = require('../controllers/askController');

const router = express.Router();

router.use(authMiddleware);

router.post('/upload', uploadDocument);
router.get('/', getDocuments);

router.post('/search', semanticSearch);
router.post('/search/documents', documentSearch);
router.post('/search/exact', exactSearch);
router.post('/ask', askQuestion);
router.get('/suggestions', getSuggestions);
router.get('/conversations', getConversations);
router.post('/conversations', saveConversation);
router.delete('/conversations/:id', deleteConversation);
router.put('/conversations/:id/title', updateConversationTitle);

router.get('/:id', getDocument);
router.put('/:id', updateDocument);
router.delete('/:id', deleteDocument);
router.post('/:id/reindex', reindexDocument);

module.exports = router;
