import API from './axios';

export const signupAPI = (data) => API.post('/auth/signup', data);
export const loginAPI = (data) => API.post('/auth/login', data);
export const forgotPasswordAPI = (data) => API.post('/auth/forgot-password', data);
export const resetPasswordAPI = (token, data) => API.post(`/auth/reset-password/${token}`, data);
export const getMeAPI = () => API.get('/auth/me');