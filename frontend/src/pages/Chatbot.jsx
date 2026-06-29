import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Loader2, 
  Sparkles, 
  User, 
  Bot, 
  FileText, 
  AlertCircle, 
  RefreshCw,
  Zap,
  Clock,
  ChevronDown,
  ChevronUp,
  History,
  Trash2,
  MessageSquare,
  Lightbulb,
  Menu,
  X,
  Search,
  ArrowRight,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';
import ReactMarkdown from 'react-markdown';

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedSources, setExpandedSources] = useState({});
  const [showHistory, setShowHistory] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [copied, setCopied] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Charger l'historique au démarrage
  useEffect(() => {
    loadHistory();
    generateSuggestions();
  }, []);

  useEffect(() => {
    scrollToBottom();
    saveHistory();
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ===== Gestion de l'historique =====
  const loadHistory = () => {
    try {
      const saved = localStorage.getItem('chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        setMessages(parsed);
      }
    } catch (e) {
      console.error('Erreur chargement historique:', e);
    }
  };

  const saveHistory = () => {
    try {
      localStorage.setItem('chat_history', JSON.stringify(messages));
    } catch (e) {
      console.error('Erreur sauvegarde historique:', e);
    }
  };

  const clearHistory = () => {
    if (window.confirm('Voulez-vous effacer tout l\'historique des conversations ?')) {
      setMessages([]);
      localStorage.removeItem('chat_history');
    }
  };

  // ===== Génération de questions suggérées =====
  const generateSuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const response = await api.get('/documents');
      const docs = response.data.documents || [];
      const indexedDocs = docs.filter(d => d.status === 'indexed');
      
      if (indexedDocs.length === 0) {
        setSuggestedQuestions([
          "Qu'est-ce que le RAG ?",
          "Comment fonctionne la recherche sémantique ?",
          "Explique-moi l'indexation de documents",
          "À quoi sert un vecteur d'embedding ?",
          "Quelle est la différence entre recherche exacte et sémantique ?"
        ]);
        setLoadingSuggestions(false);
        return;
      }

      const docTitles = indexedDocs.map(d => d.title).join(', ');
      
      const searchResponse = await api.post('/documents/search', { 
        query: 'concepts clés thèmes principaux',
        limit: 20
      });
      
      const chunks = searchResponse.data.results || [];
      
      const questions = [];
      const seen = new Set();
      
      chunks.forEach(chunk => {
        const content = chunk.content || '';
        const questionMatches = content.match(/[^.!?]+\?/g) || [];
        questionMatches.forEach(q => {
          const clean = q.trim();
          if (clean.length > 10 && clean.length < 200 && !seen.has(clean)) {
            seen.add(clean);
            questions.push(clean);
          }
        });
        
        const patterns = [
          /Qu'est-ce que\s+[^.!?]{5,50}/gi,
          /Comment\s+[^.!?]{5,50}/gi,
          /Pourquoi\s+[^.!?]{5,50}/gi,
          /Que\s+[^.!?]{5,50}\?/gi,
          /Quels sont\s+[^.!?]{5,50}\?/gi
        ];
        patterns.forEach(pattern => {
          const matches = content.match(pattern) || [];
          matches.forEach(m => {
            const clean = m.trim();
            if (clean.length > 10 && clean.length < 200 && !seen.has(clean)) {
              seen.add(clean);
              questions.push(clean);
            }
          });
        });
      });

      if (questions.length >= 4) {
        setSuggestedQuestions(questions.slice(0, 8));
      } else {
        const genericQuestions = [
          `Peux-tu résumer "${docTitles.split(',')[0] || 'ce document'}" ?`,
          `Quels sont les points clés de "${docTitles.split(',')[0] || 'ce document'}" ?`,
          "Explique-moi les concepts principaux",
          "Quelle est la conclusion de ce document ?",
          "Quelles sont les applications pratiques ?"
        ];
        setSuggestedQuestions(genericQuestions.slice(0, 6));
      }
    } catch (error) {
      console.error('Erreur génération suggestions:', error);
      setSuggestedQuestions([
        "Qu'est-ce que le RAG ?",
        "Comment fonctionne la recherche sémantique ?",
        "Explique-moi l'indexation de documents",
        "À quoi sert un vecteur d'embedding ?"
      ]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // ===== Fonctions principales =====
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleSources = (index) => {
    setExpandedSources(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopied(index);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setError('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage, timestamp: new Date().toISOString() }]);
    setLoading(true);

    try {
      const response = await api.post('/documents/ask', { 
        question: userMessage,
        limit: 10
      });
      
      const answer = response.data?.answer || 'Désolé, je n\'ai pas trouvé de réponse pertinente.';
      
      setMessages(prev => [
        ...prev,
        { 
          role: 'assistant', 
          content: answer,
          sources: response.data?.sources || [],
          timestamp: new Date().toISOString()
        }
      ]);
    } catch (error) {
      console.error('Erreur Chatbot:', error);
      
      let errorMessage = 'Désolé, une erreur est survenue.';
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      setError(errorMessage);
      
      setMessages(prev => [
        ...prev,
        { 
          role: 'assistant', 
          content: `❌ **Erreur :** ${errorMessage}\n\nVérifie que tes documents sont bien indexés (statut "indexed") et réessaie.`,
          sources: [],
          isError: true,
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const retryLastQuestion = () => {
    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    if (lastUserMessage) {
      setInput(lastUserMessage.content);
      setMessages(prev => prev.slice(0, -1));
      setError('');
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-3">
            <div className="d-flex align-items-center justify-content-center rounded-3" style={{
              width: 44, height: 44,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              boxShadow: '0 8px 32px rgba(99,102,241,0.3)'
            }}>
              <Bot size={22} className="text-white" />
            </div>
            <div>
              <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Chatbot RAG</h4>
              <div className="d-flex align-items-center gap-2">
                <span className="badge-modern success animate-pulse-slow" style={{ fontSize: '10px' }}>
                  ● En ligne
                </span>
                <span className="text-muted small">•</span>
                <span className="text-muted small">{messages.filter(m => m.role === 'user').length} questions</span>
              </div>
            </div>
          </div>
          <div className="d-flex gap-2">
            <button 
              className={`btn btn-sm d-flex align-items-center gap-1 rounded-pill px-3 ${showHistory ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setShowHistory(!showHistory)}
            >
              <History size={15} />
              {showHistory ? 'Masquer' : 'Historique'}
            </button>
            {messages.length > 0 && (
              <button 
                className="btn btn-outline-danger btn-sm rounded-pill px-3 d-flex align-items-center gap-1"
                onClick={clearHistory}
              >
                <Trash2 size={15} />
                Effacer
              </button>
            )}
            <button 
              className="btn btn-outline-primary btn-sm rounded-pill px-3 d-flex align-items-center gap-1"
              onClick={generateSuggestions}
              disabled={loadingSuggestions}
            >
              <Lightbulb size={15} />
              {loadingSuggestions ? 'Chargement...' : 'Nouvelles idées'}
            </button>
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="card-modern" style={{ height: 'calc(100vh - 260px)', overflow: 'hidden' }}>
        
        {/* Historique toggle */}
        {showHistory && messages.length > 0 && (
          <div className="p-3 border-bottom border-light" style={{ background: '#f8fafc' }}>
            <div className="d-flex flex-wrap gap-2">
              {messages.filter(m => m.role === 'user').map((msg, idx) => (
                <button
                  key={idx}
                  className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-flex align-items-center gap-1"
                  onClick={() => setInput(msg.content)}
                  style={{ fontSize: '12px' }}
                >
                  <MessageSquare size={12} />
                  <span className="text-truncate" style={{ maxWidth: '150px' }}>
                    {msg.content.length > 40 ? msg.content.substring(0, 40) + '...' : msg.content}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="p-4 overflow-auto" style={{ height: 'calc(100% - 80px)', background: '#f8fafc' }}>
          {messages.length === 0 ? (
            <div className="d-flex flex-column align-items-center justify-content-center h-100 text-center">
              {/* Illustration */}
              <div className="position-relative mb-4">
                <div className="d-flex align-items-center justify-content-center rounded-circle" style={{
                  width: 80, height: 80,
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.08))',
                  border: '1px solid rgba(99,102,241,0.1)'
                }}>
                  <Sparkles size={36} className="text-primary" />
                </div>
                <div className="position-absolute bottom-0 end-0" style={{
                  background: '#10b981',
                  borderRadius: '50%',
                  width: 20, height: 20,
                  border: '3px solid #f8fafc'
                }} />
              </div>
              
              <h5 className="fw-bold" style={{ color: '#1a1a2e' }}>Commencez une conversation</h5>
              <p className="text-muted small mb-4" style={{ maxWidth: '400px' }}>
                Posez une question sur vos documents indexés et obtenez des réponses précises
              </p>
              
              {loadingSuggestions ? (
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Chargement...</span>
                </div>
              ) : (
                <div className="d-flex flex-wrap gap-2 justify-content-center" style={{ maxWidth: '600px' }}>
                  {suggestedQuestions.map((q, i) => (
                    <button 
                      key={i}
                      className="btn btn-light btn-sm rounded-pill px-3 py-2 hover-shadow border-0"
                      onClick={() => setInput(q)}
                      style={{
                        fontSize: '13px',
                        background: 'white',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.boxShadow = '0 4px 16px rgba(99,102,241,0.08)';
                        e.target.style.transform = 'translateY(-2px)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
                        e.target.style.transform = 'translateY(0)';
                      }}
                    >
                      <Lightbulb size={12} className="me-1 text-warning" />
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div 
                key={idx} 
                className={`d-flex gap-3 mb-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                style={{ animation: 'fadeInUp 0.35s ease-out forwards' }}
              >
                {/* Avatar */}
                <div 
                  className={`rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-white border'}`}
                  style={{ width: 38, height: 38, borderColor: 'rgba(0,0,0,0.04)' }}
                >
                  {msg.role === 'user' ? <User size={16} /> : <Bot size={16} className="text-primary" />}
                </div>
                
                {/* Message */}
                <div className={msg.role === 'user' ? 'chat-message-user' : 'chat-message-bot'}>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  
                  {/* Actions */}
                  <div className="d-flex align-items-center gap-2 mt-2">
                    {msg.timestamp && (
                      <span className="text-muted small" style={{ fontSize: '10px' }}>
                        {formatTime(msg.timestamp)}
                      </span>
                    )}
                    <button
                      className="btn btn-link btn-sm p-0 text-muted opacity-50 hover-opacity-100"
                      onClick={() => copyToClipboard(msg.content, idx)}
                      style={{ fontSize: '12px', transition: 'opacity 0.2s' }}
                    >
                      {copied === idx ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                    </button>
                  </div>
                  
                  {/* Sources */}
                  {msg.sources && msg.sources.length > 0 && !msg.isError && (
                    <div className="sources mt-2">
                      <button 
                        className="btn btn-link btn-sm p-0 text-decoration-none d-flex align-items-center gap-1"
                        onClick={() => toggleSources(idx)}
                        style={{ color: '#6b7280', fontSize: '12px' }}
                      >
                        <FileText size={14} />
                        <span>{msg.sources.length} source{msg.sources.length > 1 ? 's' : ''}</span>
                        {expandedSources[idx] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                      
                      {expandedSources[idx] && (
                        <div className="mt-2 d-flex flex-wrap gap-1">
                          {msg.sources.map((source, i) => (
                            <span key={i} className="badge-modern info" style={{ fontSize: '11px' }}>
                              {source.title || `Doc #${source.document_id}`}
                              <span className="ms-1 opacity-50">
                                ({(source.similarity * 100).toFixed(0)}%)
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          
          {/* Loading */}
          {loading && (
            <div className="d-flex gap-3 mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center bg-white border" style={{ width: 38, height: 38, borderColor: 'rgba(0,0,0,0.04)' }}>
                <Bot size={16} className="text-primary" />
              </div>
              <div className="chat-message-bot">
                <div className="d-flex align-items-center gap-3">
                  <div className="d-flex gap-1">
                    <span className="d-inline-block rounded-circle bg-secondary" style={{ width: 8, height: 8, animation: 'bounce 1.4s ease-in-out infinite' }} />
                    <span className="d-inline-block rounded-circle bg-secondary" style={{ width: 8, height: 8, animation: 'bounce 1.4s ease-in-out 0.2s infinite' }} />
                    <span className="d-inline-block rounded-circle bg-secondary" style={{ width: 8, height: 8, animation: 'bounce 1.4s ease-in-out 0.4s infinite' }} />
                  </div>
                  <span className="text-muted small">Génération de la réponse...</span>
                </div>
              </div>
            </div>
          )}
          
          {/* Error */}
          {error && (
            <div className="d-flex gap-3 mb-4">
              <div className="bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 38, height: 38 }}>
                <AlertCircle size={16} className="text-danger" />
              </div>
              <div className="bg-danger bg-opacity-10 p-3 rounded-3 border border-danger border-opacity-20" style={{ maxWidth: '80%' }}>
                <p className="text-danger small mb-1 fw-semibold">⚠️ Erreur</p>
                <p className="text-danger small mb-2">{error}</p>
                <button 
                  className="btn btn-outline-danger btn-sm rounded-pill px-3" 
                  onClick={retryLastQuestion}
                >
                  <RefreshCw size={14} className="me-1" />
                  Réessayer
                </button>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-top border-light" style={{ background: 'white' }}>
          <form onSubmit={handleSubmit} className="d-flex gap-2">
            <div className="position-relative flex-grow-1">
              <input 
                ref={inputRef}
                type="text" 
                className="form-control rounded-pill" 
                placeholder="Posez votre question..." 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                disabled={loading}
                style={{
                  padding: '12px 20px',
                  border: '2px solid #e5e7eb',
                  fontSize: '14px',
                  transition: 'all 0.2s ease'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#6366f1';
                  e.target.style.boxShadow = '0 0 0 4px rgba(99,102,241,0.06)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-gradient rounded-pill px-4" 
              disabled={loading || !input.trim()}
              style={{ minWidth: '56px' }}
            >
              {loading ? <Loader2 size={18} className="spinner-border spinner-border-sm" /> : <Send size={18} />}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
        
        .hover-shadow {
          transition: all 0.2s ease;
        }
        .hover-shadow:hover {
          box-shadow: 0 4px 16px rgba(99,102,241,0.08) !important;
          transform: translateY(-2px);
        }
        
        .hover-opacity-100 {
          opacity: 0.5;
        }
        .hover-opacity-100:hover {
          opacity: 1;
        }
        
        .chat-message-user {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          border-radius: 16px 16px 4px 16px;
          padding: 14px 18px;
          max-width: 80%;
          box-shadow: 0 2px 12px rgba(99,102,241,0.15);
        }
        
        .chat-message-user a {
          color: rgba(255,255,255,0.9);
          text-decoration: underline;
        }
        
        .chat-message-bot {
          background: white;
          color: #1a1a2e;
          border-radius: 16px 16px 16px 4px;
          padding: 14px 18px;
          max-width: 80%;
          box-shadow: 0 1px 4px rgba(0,0,0,0.04);
          border: 1px solid rgba(0,0,0,0.03);
        }
        
        .chat-message-bot .sources {
          border-top: 1px solid #f0f0f0;
          padding-top: 8px;
          margin-top: 6px;
        }
        
        .badge-modern {
          padding: 3px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }
        
        .badge-modern.success {
          background: rgba(16,185,129,0.1);
          color: #10b981;
        }
        
        .badge-modern.info {
          background: rgba(99,102,241,0.08);
          color: #6366f1;
        }
        
        .btn-gradient {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          color: #fff;
          font-weight: 600;
          transition: all 0.3s ease;
        }
        .btn-gradient:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 30px rgba(99,102,241,0.25);
          color: #fff;
        }
        .btn-gradient:disabled {
          opacity: 0.5;
          transform: none;
          box-shadow: none;
        }
        
        .btn-outline-secondary {
          border-color: #e5e7eb;
          color: #6b7280;
          transition: all 0.2s ease;
        }
        .btn-outline-secondary:hover {
          background: #f8fafc;
          border-color: #d1d5db;
        }
        
        .btn-outline-danger {
          border-color: #fee2e2;
          color: #ef4444;
          transition: all 0.2s ease;
        }
        .btn-outline-danger:hover {
          background: #fef2f2;
          border-color: #fca5a5;
        }
        
        .btn-outline-primary {
          border-color: #e0e7ff;
          color: #6366f1;
          transition: all 0.2s ease;
        }
        .btn-outline-primary:hover {
          background: #eef2ff;
          border-color: #a5b4fc;
        }
      `}</style>
    </DashboardLayout>
  );
};

export default Chatbot;