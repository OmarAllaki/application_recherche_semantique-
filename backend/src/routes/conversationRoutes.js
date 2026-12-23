const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/conversationController");

router.use(auth);

router.get("/", controller.getConversations);
router.delete("/", controller.clearConversations);
router.delete("/:id", controller.deleteConversation);

module.exports = router;
