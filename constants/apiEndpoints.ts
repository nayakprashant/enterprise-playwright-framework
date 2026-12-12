/**
 * API Endpoint Constants
 * Centralized definitions for all API endpoints used across the framework.
 * Each endpoint defines the HTTP method and path.
 * The base URL is resolved from the environment configuration (config.apiUrl) at runtime.
 * Use {placeholder} segments in paths for path parameters (e.g., '/users/{id}').
 */
export const API_ENDPOINTS = {
  USERS: {
    LIST:      { method: 'GET', path: '/api/users' },
    GET_BY_ID: { method: 'GET', path: '/api/users/{id}' },
  },
} as const;
