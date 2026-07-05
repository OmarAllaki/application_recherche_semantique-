const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/conversationController");

router.get("/", auth, controller.getConversations);

module.exports = router;
