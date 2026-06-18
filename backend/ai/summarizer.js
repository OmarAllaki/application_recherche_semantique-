const { Ollama } = require('ollama');
const ollama = new Ollama({ host: 'http://localhost:11434' });

async function generateAnswer(question, context) {
    const prompt = `
Tu es un assistant expert. Utilise UNIQUEMENT les informations suivantes pour répondre à la question de l'utilisateur. 
Si la réponse ne se trouve pas dans le contexte, dis simplement que tu ne sais pas.

CONTEXTE :
${context}

QUESTION :
${question}
    `;

    const response = await ollama.chat({
        model: 'llama3',
        messages: [{ role: 'user', content: prompt }],
    });

    return response.message.content;
}

module.exports = { generateAnswer };