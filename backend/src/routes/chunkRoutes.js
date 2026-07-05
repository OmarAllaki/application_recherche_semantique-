const router = require("express").Router();
const auth = require("../middleware/auth");
const chunkController = require("../controllers/chunkController");

// Toutes les routes nécessitent une authentification
router.use(auth);

// Récupérer tous les chunks d'un document
router.get("/document/:documentId", chunkController.getChunksByDocumentId);

// Compter les chunks d'un document
router.get("/document/:documentId/count", chunkController.countChunks);

// Récupérer un chunk par son ID
router.get("/:id", chunkController.getChunkById);

// Supprimer tous les chunks d'un document (réindexation)
router.delete("/document/:documentId", chunkController.deleteChunksByDocumentId);

module.exports = router;