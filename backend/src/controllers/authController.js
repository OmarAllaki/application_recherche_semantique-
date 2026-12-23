const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

const BCRYPT_ROUNDS = 10;

function signToken(user) {
    return jwt.sign({ id: user.id, email: user.email }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn,
    });
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

exports.register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (await User.findByEmail(email)) {
        return res.status(409).json({ success: false, message: "Email déjà utilisé" });
    }

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create(name.trim(), email, hash);

    res.status(201).json({ success: true, token: signToken(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findByEmail(email);
    if (!user) {
        return res.status(404).json({ success: false, message: "Utilisateur introuvable" });
    }
    if (!(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ success: false, message: "Mot de passe incorrect" });
    }

    res.json({ success: true, token: signToken(user), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "Utilisateur introuvable" });
    res.json({ success: true, user });
});

exports.getUsers = asyncHandler(async (req, res) => {
    const users = await User.findAll();
    res.json({ success: true, count: users.length, data: users });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
    const { email, password, confirmPassword } = req.body;

    if (!email || !password || !confirmPassword) {
        return res.status(400).json({ success: false, message: "Tous les champs sont obligatoires" });
    }
    if (password !== confirmPassword) {
        return res.status(400).json({ success: false, message: "Les mots de passe ne correspondent pas" });
    }
    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: "Le mot de passe doit contenir au moins 6 caractères",
        });
    }

    const user = await User.findByEmail(String(email).trim());
    if (!user) {
        return res.status(404).json({ success: false, message: "Aucun compte trouvé avec cet email" });
    }

    await User.updatePassword(user.email, await bcrypt.hash(password, BCRYPT_ROUNDS));
    res.json({ success: true, message: "Mot de passe modifié avec succès" });
});
