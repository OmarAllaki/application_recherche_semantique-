const { python, pythonError } = require("../services/pythonClient");
const resolveDocumentScope = require("../services/documentScope");
const asyncHandler = require("../utils/asyncHandler");

exports.semanticSearch = asyncHandler(async (req, res) => {
    const { query, mode = "normal", limit, document_ids } = req.body;
    const searchMode = mode === "semantic" ? "semantic" : "normal";

    const scope = await resolveDocumentScope(req.user.id, document_ids);
    if (!scope.length) {
        return res.json({ query, mode: searchMode, total: 0, results: [], document_answers: [] });
    }

    try {
        const { data } = await python.post(
            "/api/search",
            { query, mode: searchMode, limit, document_ids: scope },
            { timeout: searchMode === "semantic" ? 180_000 : 30_000 }
        );
        res.json(data);
    } catch (err) {
        res.status(502).json({ success: false, message: pythonError(err) });
    }
});
