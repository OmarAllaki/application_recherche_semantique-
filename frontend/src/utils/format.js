/**
 * Formate les octets en format lisible (ex: 1.2 MB)
 */
export const formatBytes = (bytes = 0) => {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

/**
 * Récupère le nom du document depuis différentes clés possibles
 */
export const getDocumentName = (doc) => 
  doc?.filename || doc?.name || doc?.nom_fichier || 'Document sans nom';

/**
 * Fusionne des classes Tailwind de manière conditionnelle
 * (Pratique pour éviter les chaines vides ou undefined)
 */
export const cn = (...classes) => classes.filter(Boolean).join(' ');

/**
 * Formate une date ISO en format lisible (ex: 26 juin 2026)
 */
export const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Génère une couleur ou un badge basé sur le statut d'un document
 */
export const getStatusConfig = (status) => {
  const configs = {
    indexed: { label: 'Indexé', class: 'bg-green-50 text-green-700 border-green-200' },
    pending: { label: 'En attente', class: 'bg-amber-50 text-amber-700 border-amber-200' },
    error: { label: 'Erreur', class: 'bg-red-50 text-red-700 border-red-200' },
  };
  return configs[status] || { label: status || 'Inconnu', class: 'bg-slate-50 text-slate-600 border-slate-200' };
};