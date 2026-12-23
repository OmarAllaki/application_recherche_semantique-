const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/searchController");
const { validateSearch } = require("../middleware/validation");

router.post("/", auth, validateSearch, controller.semanticSearch);

module.exports = router;
