const router = require("express").Router();

const upload = require("../middleware/upload");

const auth = require("../middleware/auth");

const controller = require("../controllers/documentController");

router.post(
    "/upload",
    auth,
    upload.single("document"),
    controller.upload
);

router.get(
    "/stats",
    auth,
    controller.getDashboardStats
);

router.get(
    "/",
    auth,
    controller.getDocuments
);

router.patch(
    "/:id",
    auth,
    controller.updateDocument
);

router.post(
    "/:id/reindex",
    auth,
    controller.reindexDocument
);

router.delete(
    "/:id",
    auth,
    controller.deleteDocument
);

router.get(
    "/:id/content",
    auth,
    controller.getDocumentContent
);

router.get(
    "/dataset",
    auth,
    controller.getDatasetDocuments
);

router.get(
    "/dataset/:filename/pdf",
    auth,
    controller.serveDatasetPDF
);

router.post(
    "/dataset/:filename/index",
    auth,
    controller.indexDatasetDocument
);

router.delete(
    "/dataset/:filename",
    auth,
    controller.deleteDatasetDocument
);

router.get(
    "/:id/pdf",
    auth,
    controller.servePDF
);

module.exports = router;
