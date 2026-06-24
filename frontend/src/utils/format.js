export const formatBytes = (bytes = 0) => {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const size = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** size).toFixed(size ? 1 : 0)} ${units[size]}`;
};

export const getDocumentName = (doc) => doc.filename || doc.name || doc.nom_fichier || 'Document sans nom';

export const cn = (...classes) => classes.filter(Boolean).join(' ');
