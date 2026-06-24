import { useState } from 'react';

import ReactMarkdown from 'react-markdown';
import api from '../api/axiosConfig';

export default function Chatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || loading) return;

    setLoading(true);
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: question }] );

    try {
      const { data } = await api.get('/ask', { params: { q: question } });
      setMessages((prev) => [...prev, { role: 'bot', content: data.answer || '' }] );
    } catch (err) {
      console.error('Erreur chatbot', err);
      setMessages((prev) => [...prev, { role: 'bot', content: 'Erreur lors de la requête.' }] );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[80vh] bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`p-4 rounded-xl max-w-[80%] ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white ml-auto'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-gray-100 flex gap-2">
        <input
          className="flex-1 p-3 border rounded-xl"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Posez une question sur vos documents..."
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendMessage();
          }}
        />
        <button
          onClick={sendMessage}
          disabled={loading}
          className={`bg-blue-600 text-white px-6 py-2 rounded-xl ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          {loading ? '...' : 'Envoyer'}
        </button>
      </div>
    </div>
  );
}

