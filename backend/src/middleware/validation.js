const { body, validationResult } = require("express-validator");

function handle(req, res, next) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: errors.array()[0].msg,
            errors: errors.array(),
        });
    }
    return next();
}

const documentIds = body("document_ids")
    .optional({ nullable: true })
    .isArray({ max: 5000 })
    .withMessage("document_ids doit être un tableau");

exports.validateSearch = [
    body("query")
        .isString().withMessage("La requête est obligatoire")
        .trim()
        .isLength({ min: 1, max: 500 }).withMessage("La requête doit faire entre 1 et 500 caractères"),
    body("limit").optional({ nullable: true }).isInt({ min: 1, max: 100 }).toInt(),
    body("mode").optional().isIn(["normal", "semantic"]),
    documentIds,
    handle,
];

exports.validateAsk = [
    body("question")
        .isString().withMessage("La question est obligatoire")
        .trim()
        .isLength({ min: 1, max: 2000 }).withMessage("La question doit faire entre 1 et 2000 caractères"),
    body("limit").optional({ nullable: true }).isInt({ min: 1, max: 50 }).toInt(),
    documentIds,
    handle,
];

exports.validateRegister = [
    body("name").isString().trim().isLength({ min: 2, max: 120 }).withMessage("Nom invalide"),
    body("email").trim().isEmail().withMessage("Email invalide").trim().toLowerCase(),
    body("password").isString().isLength({ min: 6, max: 128 })
        .withMessage("Le mot de passe doit contenir au moins 6 caractères"),
    handle,
];

exports.validateLogin = [
    body("email").trim().isEmail().withMessage("Email invalide").trim().toLowerCase(),
    body("password").isString().notEmpty().withMessage("Mot de passe requis"),
    handle,
];
