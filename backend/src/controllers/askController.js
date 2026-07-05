const axios = require("axios");
const Conversation = require("../models/Conversation");

const PYTHON_API = process.env.PYTHON_API_URL || "http://localhost:8000";

exports.ask = async (req, res) => {

    try {

        const { question, limit, document_ids } = req.body;

        if (!question?.trim()) {
            return res.status(400).json({
                success: false,
                message: "La question est obligatoire",
            });
        }

        const response = await axios.post(
            `${PYTHON_API}/api/ask`,
            { question, limit, document_ids },
            { timeout: 120000 }
        );

        if (req.user?.id && response.data?.answer) {
            await Conversation.create({
                user_id: req.user.id,
                question: question.trim(),
                answer: response.data.answer,
                sources_count: response.data.sources?.length || 0,
            });
        }

        res.json(response.data);

    }

    catch (err) {

        res.status(500).json({

            success: false,

            message: err.response?.data?.detail || err.message

        });

    }

};
