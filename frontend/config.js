/**
 * Consistency.AI Frontend Configuration
 *
 * When deployed on Render via render.yaml, replace API_BASE_URL below
 * with your deployed Render backend URL (no trailing slash), e.g.:
 *   API_BASE_URL: "https://consistency-ai-backend.onrender.com"
 *
 * When left empty (""), the form validates and saves locally on the client
 * so the landing page also works seamlessly on GitHub Pages, Netlify, or offline.
 */
window.CONSISTENCY_CONFIG = Object.freeze({
  API_BASE_URL: "",
  REQUEST_TIMEOUT_MS: 6000
});
