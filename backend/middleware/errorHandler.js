// A importer dans ton app.js avec app.use(errorHandler)
module.exports = (err, req, res, next) => {
    console.error(`[API ERROR] ${err.message}`);
    res.status(err.status || 500).json({
        status: "error",
        message: err.message || "Une erreur interne est survenue",
        code: err.code || "INTERNAL_SERVER_ERROR"
    });
};