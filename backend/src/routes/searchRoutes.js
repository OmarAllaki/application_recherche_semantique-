const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/searchController");

router.post("/", auth, controller.semanticSearch);

module.exports = router;
