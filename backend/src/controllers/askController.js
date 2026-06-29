const { callPythonAPI } = require('../services/pythonBridge');
const pool = require('../config/db');

/**
 * Controller pour le chatbot RAG
 * Pose une question et obtient une réponse basée sur les documents indexés
 */
exports.askQuestion = async (req, res, next) => {
  try {
    const { question, limit = 5, temperature = 0.3 } = req.body;

    if (!question) {
      return res.status(400).json({ 
        success: false,
        message: 'La question est requise' 
      });
    }

    const userId = req.user.id;
    const docs = await pool.query(
      `SELECT id FROM documents WHERE user_id = $1 AND status = 'indexed' ORDER BY created_at DESC`,
      [userId]
    );
    const documentIds = docs.rows.map((doc) => doc.id);

    if (documentIds.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Aucun document indexé trouvé. Veuillez d’abord uploader et indexer des documents.'
      });
    }

    // Appeler le service Python pour la génération RAG
    const result = await callPythonAPI('/api/ask', {
      question,
      limit: parseInt(limit),
      temperature: parseFloat(temperature),
      document_ids: documentIds
    });

    res.json({
      success: true,
      answer: result.answer,
      sources: result.sources || [],
      question: question
    });

  } catch (error) {
    console.error('❌ Erreur askController:', error.message);
    
    // Gérer les erreurs spécifiques
    let statusCode = 500;
    let message = 'Erreur lors de la génération de la réponse';

    if (error.message.includes('Ollama') || error.message.includes('llama')) {
      statusCode = 503;
      message = 'Le service d\'IA (Ollama) n\'est pas disponible. Vérifiez qu\'il est bien lancé.';
    } else if (error.message.includes('documents') || error.message.includes('indexé')) {
      statusCode = 404;
      message = 'Aucun document indexé trouvé. Veuillez d\'abord uploader et indexer des documents.';
    } else if (error.message.includes('timeout')) {
      statusCode = 504;
      message = 'La génération de la réponse a pris trop de temps. Veuillez réessayer avec une question plus courte.';
    }

    res.status(statusCode).json({
      success: false,
      message: message,
      detail: process.env.NODE_ENV === 'development' ? error.message : undefined
    });

  }
};

/**
 * Récupère les suggestions de questions basées sur les documents
 */
exports.getSuggestions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 6 } = req.query;

    // Récupérer les documents indexés de l'utilisateur
    const pool = require('../config/db');
    
    const result = await pool.query(
      `SELECT id, title, description, file_name 
       FROM documents 
       WHERE user_id = $1 AND status = 'indexed' 
       ORDER BY created_at DESC 
       LIMIT 10`,
      [userId]
    );

    if (result.rows.length === 0) {
      // Suggestions par défaut si aucun document
      return res.json({
        suggestions: [
          "Qu'est-ce que le RAG ?",
          "Explique-moi les concepts clés de l'IA",
          "Comment fonctionne la recherche sémantique ?",
          "Quels sont les avantages des embeddings ?",
          "Peux-tu me donner un exemple de prompt engineering ?"
        ]
      });
    }

    // Générer des suggestions basées sur les documents
    const titles = result.rows.map(d => d.title);
    const documents = result.rows.map(d => d.title || d.file_name);
    
    // Construire des suggestions personnalisées
    const suggestions = [];
    
    // 1. Suggestions basées sur les titres
    for (const doc of documents.slice(0, 3)) {
      suggestions.push(`Explique-moi le contenu de "${doc}"`);
      suggestions.push(`Quels sont les points clés de "${doc}" ?`);
    }
    
    // 2. Suggestions générales
    const generalSuggestions = [
      "Fais un résumé de tous mes documents",
      "Quels sont les sujets abordés dans mes documents ?",
      "Donne-moi une vue d'ensemble de mes documents",
      "Qu'est-ce que le RAG (Retrieval-Augmented Generation) ?",
      "Comment fonctionne la recherche sémantique ?",
      "Explique-moi les concepts d'embeddings"
    ];
    
    // Mélanger et prendre les suggestions les plus pertinentes
    const allSuggestions = [...suggestions, ...generalSuggestions];
    
    // Filtrer les doublons
    const uniqueSuggestions = [...new Set(allSuggestions)];
    
    // Limiter le nombre de suggestions
    const finalSuggestions = uniqueSuggestions.slice(0, parseInt(limit));

    res.json({
      suggestions: finalSuggestions,
      documentCount: result.rows.length,
      documents: result.rows.map(d => ({ id: d.id, title: d.title || d.file_name }))
    });

  } catch (error) {
    console.error('❌ Erreur getSuggestions:', error.message);
    
    // Suggestions par défaut en cas d'erreur
    res.json({
      suggestions: [
        "Qu'est-ce que le RAG ?",
        "Explique-moi ce document en résumé",
        "Quels sont les concepts clés ?",
        "Peux-tu me donner un exemple ?",
        "Comment fonctionne la recherche sémantique ?",
        "Qu'est-ce que les embeddings ?"
      ],
      documentCount: 0,
      error: 'Erreur lors de la génération des suggestions'
    });
  }
};

/**
 * Sauvegarde une conversation (historique)
 */
exports.saveConversation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id, messages, title } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Les messages sont requis'
      });
    }

    // Sauvegarder dans la base de données (table conversations)
    const pool = require('../config/db');
    
    // Vérifier si la table existe, sinon la créer
    await pool.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) DEFAULT 'Nouvelle conversation',
        messages JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    const fallbackTitle = messages.find((message) => message.role === 'user')?.content?.slice(0, 80) || 'Nouvelle conversation';
    const conversationTitle = title || fallbackTitle;

    let result;
    if (id) {
      result = await pool.query(
        `UPDATE conversations
         SET title = $1, messages = $2, updated_at = NOW()
         WHERE id = $3 AND user_id = $4
         RETURNING id, title, created_at, updated_at`,
        [conversationTitle, JSON.stringify(messages), id, userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Conversation non trouvée'
        });
      }
    } else {
      result = await pool.query(
        `INSERT INTO conversations (user_id, title, messages, updated_at)
         VALUES ($1, $2, $3, NOW())
         RETURNING id, title, created_at, updated_at`,
        [userId, conversationTitle, JSON.stringify(messages)]
      );
    }

    res.json({
      success: true,
      conversation: result.rows[0],
      message: 'Conversation sauvegardée'
    });

  } catch (error) {
    console.error('❌ Erreur saveConversation:', error.message);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la sauvegarde de la conversation'
    });
  }
};

/**
 * Récupère l'historique des conversations
 */
exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 20, offset = 0 } = req.query;

    const pool = require('../config/db');
    
    // Vérifier si la table existe
    await pool.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) DEFAULT 'Nouvelle conversation',
        messages JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    const result = await pool.query(
      `SELECT id, title, messages, created_at, updated_at
       FROM conversations
       WHERE user_id = $1
       ORDER BY updated_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, parseInt(limit), parseInt(offset)]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM conversations WHERE user_id = $1`,
      [userId]
    );

    res.json({
      success: true,
      conversations: result.rows,
      total: parseInt(countResult.rows[0].count),
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('❌ Erreur getConversations:', error.message);
    res.json({
      success: true,
      conversations: [],
      total: 0
    });
  }
};

/**
 * Supprime une conversation
 */
exports.deleteConversation = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const pool = require('../config/db');
    
    const result = await pool.query(
      `DELETE FROM conversations 
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée'
      });
    }

    res.json({
      success: true,
      message: 'Conversation supprimée'
    });

  } catch (error) {
    console.error('❌ Erreur deleteConversation:', error.message);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
};

/**
 * Met à jour le titre d'une conversation
 */
exports.updateConversationTitle = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Le titre est requis'
      });
    }

    const result = await pool.query(
      `UPDATE conversations 
       SET title = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id, title, updated_at`,
      [title, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée'
      });
    }

    res.json({
      success: true,
      conversation: result.rows[0],
      message: 'Titre mis à jour'
    });

  } catch (error) {
    console.error('❌ Erreur updateConversationTitle:', error.message);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour'
    });
  }
};
