const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const documentRoutes = require("./routes/documentRoutes");
const searchRoutes = require("./routes/searchRoutes");
const askRoutes = require("./routes/askRoutes");
const conversationRoutes = require("./routes/conversationRoutes");

const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());

app.use(helmet());

app.use(morgan("dev"));

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {

    res.json({

        success: true,

        message: "Semantic Search API"

    });

});

app.use("/api/auth", authRoutes);

app.use("/api/documents", documentRoutes);

app.use("/api/search", searchRoutes);

app.use("/api/ask", askRoutes);

app.use("/api/conversations", conversationRoutes);

app.use(errorHandler);

module.exports = app;
