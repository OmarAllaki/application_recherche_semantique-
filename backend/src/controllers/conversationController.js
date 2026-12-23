const Conversation = require("../models/Conversation");
const asyncHandler = require("../utils/asyncHandler");

exports.getConversations = asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 1000);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    res.json(await Conversation.findAllByUser(req.user.id, { limit, offset }));
});
