const axios = require('axios');
const path = require('path');

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://localhost:8000';

const callPythonAPI = async (endpoint, data, timeout = 600000) => {
  try {
    const url = `${PYTHON_API_URL}${endpoint}`;
    console.log(`📤 [Python] ${endpoint} - envoi...`);
    
    const response = await axios.post(url, data, {
      headers: { 'Content-Type': 'application/json' },
      timeout: timeout
    });
    
    console.log(`📥 [Python] ${endpoint} - OK`);
    return response.data;
    
  } catch (error) {
    console.error(`❌ [Python] ${endpoint} - ERREUR:`, error.message);
    if (error.code === 'ECONNREFUSED') {
      throw new Error('❌ Le service Python n\'est pas accessible sur le port 8000. Lance "python app.py" dans le dossier python-ai.');
    }
    if (error.response) {
      console.error('   Détail:', error.response.data);
      throw new Error(error.response.data?.detail || error.response.data?.message || 'Erreur Python');
    }
    throw error;
  }
};

module.exports = { callPythonAPI };