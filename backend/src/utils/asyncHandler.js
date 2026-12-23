/**
 * Enveloppe un handler async : toute erreur est transmise au middleware d'erreurs.
 */
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
