const Document = require('../models/Document');
const upload = require('../middleware/upload');
const { callPythonAPI } = require('../services/pythonBridge');
const fs = require('fs');
const path = require('path');

const toFileUrl = (filePath) => {
  if (!filePath) return null;
  return `/uploads/${encodeURIComponent(path.basename(filePath))}`;
};

exports.uploadDocument = async (req, res, next) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier téléchargé' });
    }

    try {
      const { title, description } = req.body;
      const userId = req.user.id;

      console.log(`📄 Upload du fichier: ${req.file.originalname}`);

      const doc = await Document.create({
        userId,
        title: title || req.file.originalname,
        description: description || '',
        fileName: req.file.originalname,
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        size: req.file.size
      });

      console.log(`📄 Document créé: ID ${doc.id}`);

      // Répondre immédiatement
      res.status(201).json({
        message: 'Document uploadé, indexation en cours...',
        document: doc
      });

      // Lancer l'indexation en arrière-plan
      setTimeout(async () => {
        try {
          console.log(`🔄 Indexation du document ${doc.id}...`);
          const absolutePath = path.resolve(req.file.path);
          
          await callPythonAPI('/api/documents/process', {
            document_id: doc.id,
            file_path: absolutePath,
            mime_type: req.file.mimetype
          });
          
          console.log(`✅ Document ${doc.id} indexé avec succès`);
        } catch (pyError) {
          console.error(`❌ Erreur indexation document ${doc.id}:`, pyError.message);
          await Document.updateStatus(doc.id, 'failed');
        }
      }, 100);

    } catch (error) {
      console.error('❌ Erreur upload:', error.message);
      res.status(500).json({ message: 'Erreur lors de l\'upload' });
    }
  });
};

exports.getDocuments = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 50, offset = 0 } = req.query;
    const docs = await Document.findByUser(userId, parseInt(limit), parseInt(offset));
    res.json({ documents: docs });
  } catch (error) {
    next(error);
  }
};

exports.getDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const doc = await Document.findById(id, userId);
    if (!doc) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }
    const chunks = await Document.getChunks(id);
    res.json({
      document: {
        ...doc,
        file_url: toFileUrl(doc.file_path),
        is_pdf: doc.mime_type === 'application/pdf'
      },
      chunks
    });
  } catch (error) {
    next(error);
  }
};

exports.updateDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { title, description } = req.body;
    const doc = await Document.update(id, userId, { title, description });
    if (!doc) return res.status(404).json({ message: 'Document non trouvé' });
    res.json({ message: 'Document mis à jour', document: doc });
  } catch (error) {
    next(error);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const doc = await Document.findById(id, userId);
    if (!doc) return res.status(404).json({ message: 'Document non trouvé' });
    
    if (doc.file_path && fs.existsSync(doc.file_path)) {
      fs.unlinkSync(doc.file_path);
    }
    await Document.deleteChunks(id);
    await Document.delete(id, userId);
    res.json({ message: 'Document supprimé' });
  } catch (error) {
    next(error);
  }
};

exports.reindexDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const doc = await Document.findById(id, userId);
    if (!doc) return res.status(404).json({ message: 'Document non trouvé' });
    
    await Document.deleteChunks(id);
    await Document.updateStatus(id, 'pending');
    
    const absolutePath = path.resolve(doc.file_path);
    await callPythonAPI('/api/documents/process', {
      document_id: doc.id,
      file_path: absolutePath,
      mime_type: doc.mime_type
    });
    
    res.json({ message: 'Réindexation lancée' });
  } catch (error) {
    next(error);
  }
};
