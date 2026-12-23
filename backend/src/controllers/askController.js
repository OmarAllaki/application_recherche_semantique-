const Conversation = require("../models/Conversation");
const { python, pythonError } = require("../services/pythonClient");
const resolveDocumentScope = require("../services/documentScope");
const asyncHandler = require("../utils/asyncHandler");

exports.ask = asyncHandler(async (req, res) => {
    const { question, limit, document_ids } = req.body;

    const scope = await resolveDocumentScope(req.user.id, document_ids);
    if (!scope.length) {
        return res.json({
            answer: "Aucun document indexé n'est disponible. Ajoutez ou indexez un document pour commencer.",
            sources: [],
            document_answers: [],
        });
    }

    let data;
    try {
        ({ data } = await python.post(
            "/api/ask",
            { question, limit, document_ids: scope },
            { timeout: 180_000 }
        ));
    } catch (err) {
        return res.status(502).json({ success: false, message: pythonError(err) });
    }

    if (data?.answer) {
        // Historique enregistré sans bloquer la réponse
        Conversation.create({
            user_id: req.user.id,
            question,
            answer: data.answer,
            sources_count: data.sources?.length || 0,
        }).catch((err) => console.error("Conversation save failed:", err.message));
    }

    res.json(data);
});
