const axios = require("axios");

const PYTHON_API = process.env.PYTHON_API_URL || "http://localhost:8000";

exports.semanticSearch = async (req, res) => {

    try {

        const { query, mode = "normal", limit, document_ids } = req.body;

        if (!query?.trim()) {
            return res.status(400).json({
                success: false,
                message: "La requête est obligatoire",
            });
        }

        const searchMode = mode === "semantic" ? "semantic" : "normal";

        const response = await axios.post(
            `${PYTHON_API}/api/search`,
            { query, mode: searchMode, limit, document_ids },
            { timeout: searchMode === "semantic" ? 120000 : 60000 }
        );

        res.json(response.data);

    }

    catch (err) {

        res.status(500).json({

            success: false,

            message: err.response?.data?.detail || err.message

        });

    }

};
