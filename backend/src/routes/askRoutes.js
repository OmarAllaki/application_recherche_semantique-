const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/askController");

router.post("/", auth, controller.ask);

module.exports = router;
