const router = require("express").Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/authController");
const { validateRegister, validateLogin } = require("../middleware/validation");

router.post("/register", validateRegister, controller.register);
router.post("/login", validateLogin, controller.login);
router.post("/forgot-password", controller.forgotPassword);
router.get("/me", auth, controller.me);
router.get("/users", auth, controller.getUsers);

module.exports = router;
