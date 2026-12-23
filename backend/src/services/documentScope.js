const Document = require("../models/Document");

/**
 * Détermine les documents interrogeables par l'utilisateur.
 * - Si des IDs sont fournis, on ne garde que ceux qui lui appartiennent.
 * - Sinon, tous ses documents prêts.
 * Empêche toute fuite de contenu entre utilisateurs.
 */
module.exports = async function resolveDocumentScope(userId, requestedIds) {
    if (Array.isArray(requestedIds) && requestedIds.length) {
        return Document.filterIdsForUser(requestedIds, userId);
    }
    return Document.readyIdsForUser(userId);
};
