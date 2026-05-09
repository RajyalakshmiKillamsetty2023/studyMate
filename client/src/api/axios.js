// src/api/axios.js — THE REAL FILE (was missing / misnamed in your project)
// Bug: your axios.js file actually contained PublicRoute.jsx content.
// This is the correct axios instance that auth.js imports.

import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Attach JWT token to every request automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default API;