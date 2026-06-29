import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Clock, MessageSquare, RefreshCw, Trash2 } from 'lucide-react';
import api from '../api/axiosConfig';
import DashboardLayout from '../layouts/DashboardLayout';

const ConversationHistory = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const response = await api.get('/documents/conversations');
      setConversations(response.data?.conversations || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const openConversation = (conversation) => {
    navigate('/chatbot', { state: { conversation } });
  };

  const deleteConversation = async (event, id) => {
    event.stopPropagation();
    await api.delete(`/documents/conversations/${id}`);
    setConversations((items) => items.filter((item) => item.id !== id));
  };

  return (
    <DashboardLayout>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Historique des conversations</h4>
          <p className="text-muted mb-0">Reprends tes échanges avec le chatbot RAG.</p>
        </div>
        <button className="btn btn-light d-flex align-items-center gap-2" onClick={loadConversations}>
          <RefreshCw size={16} /> Actualiser
        </button>
      </div>

      {loading ? (
        <div className="loading-state">
          <RefreshCw size={32} className="spin text-primary" />
          <p>Chargement de l'historique...</p>
        </div>
      ) : conversations.length === 0 ? (
        <div className="empty-results">
          <Bot size={36} />
          <h6>Aucune conversation sauvegardée</h6>
          <p>Pose une question au chatbot pour créer ton premier historique.</p>
          <button className="btn btn-gradient" onClick={() => navigate('/chatbot')}>Ouvrir le chatbot</button>
        </div>
      ) : (
        <div className="history-grid">
          {conversations.map((conversation) => {
            const messages = Array.isArray(conversation.messages) ? conversation.messages : [];
            const lastMessage = messages[messages.length - 1]?.content || 'Conversation RAG';
            const userCount = messages.filter((message) => message.role === 'user').length;

            return (
              <button
                key={conversation.id}
                className="history-card"
                onClick={() => openConversation(conversation)}
              >
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div className="history-icon"><MessageSquare size={20} /></div>
                  <button className="history-delete" onClick={(event) => deleteConversation(event, conversation.id)} title="Supprimer">
                    <Trash2 size={16} />
                  </button>
                </div>
                <h6>{conversation.title || 'Conversation'}</h6>
                <p>{lastMessage}</p>
                <div className="history-meta">
                  <span><Clock size={13} /> {new Date(conversation.updated_at || conversation.created_at).toLocaleString('fr-FR')}</span>
                  <span>{userCount} question{userCount > 1 ? 's' : ''}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default ConversationHistory;
