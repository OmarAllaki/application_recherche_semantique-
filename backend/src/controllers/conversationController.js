const Conversation = require("../models/Conversation");
const asyncHandler = require("../utils/asyncHandler");

exports.getConversations = asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 1000);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    res.json(await Conversation.findAllByUser(req.user.id, { limit, offset }));
});

exports.deleteConversation = asyncHandler(async (req, res) => {
    const removed = await Conversation.removeByIdForUser(req.params.id, req.user.id);
    if (!removed) {
        return res.status(404).json({ success: false, message: "Conversation introuvable" });
    }
    res.json({ success: true });
});

exports.clearConversations = asyncHandler(async (req, res) => {
    const deleted = await Conversation.clearForUser(req.user.id);
    res.json({ success: true, deleted });
});
