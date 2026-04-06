// All fetch() calls in the frontend use this base URL.
// In Docker: NEXT_PUBLIC_API_URL is set to http://localhost:8080 via docker-compose.
// In local dev: create a .env.local with NEXT_PUBLIC_API_URL=http://localhost:8080
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export default API;
