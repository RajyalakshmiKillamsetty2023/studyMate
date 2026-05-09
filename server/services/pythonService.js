const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const getPythonURL = () => {
  const url = process.env.PYTHON_SERVICE_URL;
  if (!url) throw new Error('PYTHON_SERVICE_URL is not defined');
  return url;
};

// ─── Process a PDF — called by pdfController after upload ────────────────────
// Returns: { chunk_count, summary, topics, suggested_questions }
exports.processPDF = async (filePath, fileName, chatId) => {
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath), fileName);
  form.append('chat_id', chatId.toString());

  const response = await axios.post(
    `${getPythonURL()}/process`,
    form,
    { headers: form.getHeaders(), timeout: 120_000 }
  );
  return response.data;
};

// ─── Query FAISS index — called by messageController ─────────────────────────
// Returns: { chunks: [{ text, page_number, score, ... }] }
exports.queryPDF = async (chatId, question, topK = 5) => {
  const response = await axios.post(
    `${getPythonURL()}/query`,
    { chat_id: chatId, question, top_k: topK },
    { timeout: 30_000 }
  );
  return response.data;
};

// ─── NEXT-3: Get all chunks for a specific page ───────────────────────────────
// Returns: { chunks: [{ text, page_number, chunk_index, ... }] }
exports.getPageChunks = async (chatId, pageNumber) => {
  const response = await axios.post(
    `${getPythonURL()}/page-chunks`,
    { chat_id: chatId, page_number: pageNumber },
    { timeout: 15_000 }
  );
  return response.data;
};

// ─── Delete FAISS index — called by chatController on chat delete ─────────────
exports.deleteIndex = async (chatId) => {
  await axios.delete(
    `${getPythonURL()}/index`,
    { data: { chat_id: chatId }, timeout: 10_000 }
  );
};

// ─── Keep-alive ping — called every 10 min from app.js ───────────────────────
exports.pingMLService = async () => {
  const url = process.env.PYTHON_SERVICE_URL;
  if (!url) {
    console.warn('[ML] ping skipped: PYTHON_SERVICE_URL not set');
    return;
  }
  try {
    await axios.get(`${url}/health`, { timeout: 5_000 });
    console.log('[ML] ping ok');
  } catch (e) {
    console.warn('[ML] ping failed:', e.message);
  }
};