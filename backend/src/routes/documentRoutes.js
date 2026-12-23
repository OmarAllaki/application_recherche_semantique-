const router = require("express").Router();
const auth = require("../middleware/auth");
const upload = require("../middleware/upload");
const controller = require("../controllers/documentController");

router.use(auth);

// Documents de l'utilisateur
router.get("/", controller.getDocuments);
router.get("/stats", controller.getDashboardStats);
router.post("/upload", upload.single("document"), controller.upload);

// Dataset (dossier documents_pdf) — déclaré avant les routes /:id
router.get("/dataset", controller.getDatasetDocuments);
router.get("/dataset/:filename/pdf", controller.serveDatasetPDF);
router.post("/dataset/:filename/index", controller.indexDatasetDocument);
router.delete("/dataset/:filename", controller.deleteDatasetDocument);

// Document par id
router.patch("/:id", controller.updateDocument);
router.delete("/:id", controller.deleteDocument);
router.post("/:id/reindex", controller.reindexDocument);
router.get("/:id/content", controller.getDocumentContent);
router.get("/:id/pdf", controller.servePDF);

module.exports = router;
