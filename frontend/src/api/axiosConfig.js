import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api', // backend tourne sur 3000
});

// Ajout automatique du token JWT pour chaque requête
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;