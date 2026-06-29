import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles/dynamic-ui.css';
import './index.css';  // ← Vérifie que c'est bien présent

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
