module.exports = (err, req, res, next) => {
    console.error('❌ Error Handler:', {
        message: err.message,
        stack: err.stack,
        status: err.status
    });

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Erreur serveur interne",
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};