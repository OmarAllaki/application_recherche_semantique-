const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/askController");
const { validateAsk } = require("../middleware/validation");

router.post("/", auth, validateAsk, controller.ask);

module.exports = router;
