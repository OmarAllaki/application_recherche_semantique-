// backend/src/services/pythonBridge.js
import axios from 'axios';

export const callPythonAiService = async (payload) => {
  try {
    // Communication avec le microservice Python via HTTP/FastAPI
    const response = await axios.post(`${process.env.PYTHON_AI_URL}/v1/process`, payload, {
      timeout: 30000, // Timeout de 30s pour les tâches IA lourdes
      headers: { 'Content-Type': 'application/json' }
    });
    return response.data;
  } catch (error) {
    console.error('Python Bridge Error:', error.message);
    throw new Error('Service IA indisponible');
  }
};