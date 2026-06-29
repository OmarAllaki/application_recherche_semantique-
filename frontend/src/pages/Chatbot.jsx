import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  Bot,
  Check,
  Copy,
  FileText,
  History,
  Lightbulb,
  Loader2,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  User
} from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';

const defaultSuggestions = [
  "Résume mes documents en 5 points",
  "Quels sont les concepts clés ?",
  "Explique-moi ce document simplement",
  "Quelles informations parlent de Python ?"
];

const Chatbot = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const [conversationId, setConversationId] = useState(null);
  const [title, setTitle] = useState('Nouvelle conversation');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState(defaultSuggestions);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(null);
  const [error, setError] = useState('');

  const userQuestionCount = useMemo(
    () => messages.filter((message) => message.role === 'user').length,
    [messages]
  );

  useEffect(() => {
    const selected = location.state?.conversation;
    if (selected) {
      setConversationId(selected.id);
      setTitle(selected.title || 'Conversation');
      setMessages(Array.isArray(selected.messages) ? selected.messages : []);
      return;
    }

    const draft = localStorage.getItem('chatbot_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setConversationId(parsed.id || null);
        setTitle(parsed.title || 'Nouvelle conversation');
        setMessages(parsed.messages || []);
      } catch {
        localStorage.removeItem('chatbot_draft');
      }
    }
  }, [location.state]);

  useEffect(() => {
    api.get('/documents/suggestions')
      .then((response) => setSuggestions(response.data?.suggestions?.length ? response.data.suggestions : defaultSuggestions))
      .catch(() => setSuggestions(defaultSuggestions));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    localStorage.setItem('chatbot_draft', JSON.stringify({ id: conversationId, title, messages }));
  }, [conversationId, messages, title]);

  const saveConversation = async (nextMessages = messages, nextTitle = title) => {
    if (!nextMessages.length) return;
    setSaving(true);
    try {
      const response = await api.post('/documents/conversations', {
        id: conversationId,
        title: nextTitle,
        messages: nextMessages
      });
      const saved = response.data?.conversation;
      if (saved?.id) {
        setConversationId(saved.id);
        setTitle(saved.title || nextTitle);
      }
    } finally {
      setSaving(false);
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setTitle('Nouvelle conversation');
    setMessages([]);
    setInput('');
    setError('');
    localStorage.removeItem('chatbot_draft');
  };

  const clearConversation = () => {
    setMessages([]);
    setError('');
    localStorage.removeItem('chatbot_draft');
  };

  const copyMessage = async (content, index) => {
    await navigator.clipboard.writeText(content);
    setCopied(index);
    setTimeout(() => setCopied(null), 1600);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const questionTitle = title === 'Nouvelle conversation' ? question.slice(0, 80) : title;
    const userMessage = { role: 'user', content: question, timestamp: new Date().toISOString() };
    const pendingMessages = [...messages, userMessage];

    setInput('');
    setError('');
    setTitle(questionTitle);
    setMessages(pendingMessages);
    setLoading(true);

    try {
      const response = await api.post('/documents/ask', { question, limit: 15 });
      const assistantMessage = {
        role: 'assistant',
        content: response.data?.answer || "Je n'ai pas trouvé de réponse dans vos documents.",
        sources: response.data?.sources || [],
        timestamp: new Date().toISOString()
      };
      const nextMessages = [...pendingMessages, assistantMessage];
      setMessages(nextMessages);
      await saveConversation(nextMessages, questionTitle);
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data?.detail || 'Erreur pendant la génération de la réponse.';
      setError(message);
      setMessages([
        ...pendingMessages,
        {
          role: 'assistant',
          content: `**Erreur :** ${message}`,
          sources: [],
          timestamp: new Date().toISOString(),
          isError: true
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="chatbot-workspace">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <div className="assistant-orb">
              <Bot size={24} />
            </div>
            <div>
              <h4 className="fw-bold mb-1">Chatbot RAG</h4>
              <div className="d-flex flex-wrap align-items-center gap-2 text-muted small">
                <span className="status-chip">En ligne</span>
                <span>{userQuestionCount} question{userQuestionCount > 1 ? 's' : ''}</span>
                {saving && <span>Sauvegarde...</span>}
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-light btn-sm d-flex align-items-center gap-2" onClick={() => navigate('/history')}>
              <History size={16} /> Historique
            </button>
            <button className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2" onClick={() => saveConversation()} disabled={!messages.length || saving}>
              <Save size={16} /> Sauvegarder
            </button>
            <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={startNewConversation}>
              <Plus size={16} /> Nouveau
            </button>
            <button className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2" onClick={clearConversation} disabled={!messages.length}>
              <Trash2 size={16} /> Vider
            </button>
          </div>
        </div>

        <div className="chat-shell">
          <div className="chat-stream">
            {messages.length === 0 ? (
              <div className="empty-chat">
                <div className="assistant-orb large">
                  <Sparkles size={34} />
                </div>
                <h5 className="fw-bold">Pose une question sur tes documents</h5>
                <p className="text-muted">Le chatbot récupère les passages pertinents, puis répond avec les sources.</p>
                <div className="suggestion-grid">
                  {suggestions.map((suggestion) => (
                    <button key={suggestion} className="suggestion-pill" onClick={() => setInput(suggestion)}>
                      <Lightbulb size={14} /> {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div key={`${message.timestamp}-${index}`} className={`message-row ${message.role === 'user' ? 'user' : 'assistant'}`}>
                  <div className="message-avatar">
                    {message.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={`message-bubble ${message.isError ? 'error' : ''}`}>
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                    <div className="message-actions">
                      <span>{message.timestamp ? new Date(message.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                      <button type="button" onClick={() => copyMessage(message.content, index)} title="Copier">
                        {copied === index ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                    {message.sources?.length > 0 && (
                      <div className="source-list">
                        {message.sources.slice(0, 6).map((source, sourceIndex) => (
                          <span key={`${source.document_id}-${sourceIndex}`} className="source-chip">
                            <FileText size={13} />
                            {source.title || `Document #${source.document_id}`}
                            {source.similarity !== undefined && <strong>{Math.round(source.similarity * 100)}%</strong>}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="message-row assistant">
                <div className="message-avatar"><Bot size={16} /></div>
                <div className="message-bubble typing">
                  <span />
                  <span />
                  <span />
                  <small>Analyse des documents...</small>
                </div>
              </div>
            )}

            {error && <div className="alert alert-danger py-2 px-3 mt-2">{error}</div>}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-composer" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Demande un résumé, une définition, une comparaison..."
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} title="Envoyer">
              {loading ? <Loader2 size={20} className="spin" /> : <Send size={20} />}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Chatbot;
