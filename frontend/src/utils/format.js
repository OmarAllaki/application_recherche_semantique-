export function truncate(text, length = 120) {
  if (!text) return "";
  return text.length > length ? text.slice(0, length) + "..." : text;
}

export function formatScore(score) {
  return Number(score).toFixed(3);
}