import API from './axios';

export const createChatAPI = (data) => API.post('/chats', data);
export const getChatsAPI = () => API.get('/chats');
export const getChatByIdAPI = (id) => API.get(`/chats/${id}`);
export const getMessagesAPI = (chatId) => API.get(`/chats/${chatId}/messages`);
export const renameChatAPI = (id, name) => API.patch(`/chats/${id}/rename`, { name });
export const deleteChatAPI = (id) => API.delete(`/chats/${id}`);

export const uploadPDFAPI = (chatId, file) => {
  const form = new FormData();
  form.append('pdfs', file);      // ← matches upload.array('pdfs', 5)
  form.append('chatId', chatId);  // ← chatId in body
  return API.post('/pdf/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getPDFStatusAPI = (chatId) => API.get(`/pdf/status/${chatId}`);

export const sendMessageAPI = (chatId, content) =>
  API.post(`/chats/${chatId}/messages`, { content });