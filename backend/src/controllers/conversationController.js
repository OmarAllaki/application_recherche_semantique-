const Conversation = require("../models/Conversation");

exports.getConversations = async (req, res) => {
    try {
        const conversations = await Conversation.findAllByUser(req.user.id);
        res.json(conversations);
    } catch (err) {
        console.error("❌ Erreur getConversations:", err);
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};
