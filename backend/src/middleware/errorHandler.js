const config = require("../config");

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
    let status = err.status || err.statusCode || 500;

    // Erreurs Multer (taille, type de fichier...)
    if (err.name === "MulterError") {
        status = 400;
        if (err.code === "LIMIT_FILE_SIZE") {
            err.message = `Fichier trop volumineux (max ${config.maxUploadMb} Mo)`;
        }
    }

    if (status >= 500) {
        console.error("Unhandled error:", err);
    }

    res.status(status).json({
        success: false,
        message: status >= 500 && config.isProduction ? "Erreur serveur interne" : err.message,
        ...(!config.isProduction && status >= 500 && { stack: err.stack }),
    });
};
