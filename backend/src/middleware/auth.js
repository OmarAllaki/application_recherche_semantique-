const jwt = require("jsonwebtoken");
const config = require("../config");

/**
 * Vérifie le JWT (header Authorization: Bearer <token>, ou ?token= pour les
 * <iframe>/<a target="_blank"> qui ne peuvent pas envoyer de header).
 */
module.exports = (req, res, next) => {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.slice(7);
    }
    if (!token && req.query?.token) {
        token = String(req.query.token);
    }

    if (!token) {
        return res.status(401).json({ success: false, message: "Token manquant" });
    }

    try {
        const decoded = jwt.verify(token, config.jwtSecret);
        if (!decoded?.id) {
            return res.status(401).json({ success: false, message: "Token invalide" });
        }
        req.user = { id: decoded.id, email: decoded.email };
        return next();
    } catch {
        return res.status(401).json({ success: false, message: "Token invalide ou expiré" });
    }
};
