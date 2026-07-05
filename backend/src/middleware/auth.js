const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
    try {
        // 1. Récupérer le token
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ 
                success: false,
                message: "Token manquant" 
            });
        }

        const token = authHeader.split(" ")[1];
        if (!token) {
            return res.status(401).json({ 
                success: false,
                message: "Token mal formé" 
            });
        }

        // 2. Vérifier le token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 3. Vérifier que le token contient un id
        if (!decoded || !decoded.id) {
            return res.status(401).json({ 
                success: false,
                message: "Token invalide (id manquant)" 
            });
        }

        // 4. Attacher l'utilisateur à la requête
        req.user = {
            id: decoded.id,
            email: decoded.email,
        };

        console.log(`✅ Utilisateur authentifié : ${req.user.email} (ID: ${req.user.id})`);
        next();

    } catch (err) {
        console.error("❌ Erreur d'authentification :", err.message);
        return res.status(401).json({ 
            success: false,
            message: "Token invalide ou expiré" 
        });
    }
};