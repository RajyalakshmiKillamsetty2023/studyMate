const Message = require('../models/Message');
const Chat = require('../models/Chat');
const { queryPDF } = require('../services/pythonService');
const axios = require('axios');

// ─── Quick action detection ───────────────────────────────────────────────────
const QUICK_ACTIONS = {
  notes: {
    match: /generate.*notes|create.*notes|make.*notes/i,
    system: `You are StudyMate, an expert AI study assistant. You have been given extracted content from a student's PDF. Generate comprehensive, well-structured study notes. Use clear headings (##), bullet points, bold key terms, and include definitions. Be thorough — students need complete notes they can study from directly.`,
  },
  quiz: {
    match: /create.*quiz|make.*quiz|generate.*quiz/i,
    system: `You are StudyMate, an expert AI study assistant. You have been given extracted content from a student's PDF. Create a 5-question MCQ quiz. Format each question as:

**Q1. [Question]**
- A) [option]
- B) [option]
- C) [option]
- D) [option]

✅ **Answer: [letter]) [option]**
💡 *Explanation: [brief explanation]*

---`,
  },
  questionpaper: {
    match: /question paper|exam.*question|generate.*paper/i,
    system: `You are StudyMate, an expert AI study assistant. You have been given extracted content from a student's PDF. Create a structured exam question paper with:

**Section A — Short Answer** (5 questions × 2 marks = 10 marks)
**Section B — Medium Answer** (3 questions × 5 marks = 15 marks)
**Section C — Long Answer** (1 question × 10 marks = 10 marks)

Include clear marks for each question. Make questions test understanding, not just recall.`,
  },
  mindmap: {
    match: /mind map|mindmap|key concepts.*map|map.*concepts/i,
    system: `You are StudyMate, an expert AI study assistant. You have been given extracted content from a student's PDF. Create a detailed mind map in text format using this structure:

# [Main Topic]

## 🔷 [Branch 1]
  - [Sub-topic]
    - [Detail]
  - [Sub-topic]

## 🔷 [Branch 2]
  - [Sub-topic]

Use emojis for visual interest. Cover all key concepts from the content.`,
  },
};

const detectQuickAction = (content) => {
  for (const action of Object.values(QUICK_ACTIONS)) {
    if (action.match.test(content)) return action.system;
  }
  return null;
};

const formatContext = (chunks) =>
  chunks.map(c => `[Page ${c.page_number}]\n${c.text}`).join('\n\n');

const getHistory = async (chatId, limit = 8) => {
  const msgs = await Message.find({
    chatId,
    role: { $in: ['user', 'assistant'] },
    type: 'text',
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return msgs.reverse().map(m => ({ role: m.role, content: m.content }));
};

// ─── Groq caller — shared helper ─────────────────────────────────────────────
const callGroq = async (messages, { maxTokens = 2048, temperature = 0.4 } = {}) => {
  const models = [
    { model: 'llama-3.3-70b-versatile', max_tokens: maxTokens },
    { model: 'llama-3.1-8b-instant',    max_tokens: Math.min(maxTokens, 1024) },
  ];

  for (const { model, max_tokens } of models) {
    try {
      const resp = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        { model, messages, max_tokens, temperature },
        {
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 30_000,
        }
      );
      return resp.data.choices[0].message.content.trim();
    } catch (e) {
      console.warn(`Groq ${model} failed:`, e.response?.data?.error?.message || e.message);
      if (model === 'llama-3.1-8b-instant') throw e; // both failed
    }
  }
};

// ─── NEXT-1: Generate 3 follow-up questions after an AI answer ────────────────
// Uses a short, cheap Groq call — low token budget, fast.
const generateFollowUpQuestions = async (question, answer, context) => {
  try {
    const prompt = `A student asked: "${question}"

The AI answered: "${answer.slice(0, 600)}${answer.length > 600 ? '...' : ''}"

Generate exactly 3 short follow-up questions the student might want to ask next.
Rules:
- Each question must be on its own line, starting with a number: 1. 2. 3.
- Questions must be specific to this answer, not generic
- Max 12 words each
- No preamble, no explanation, just the 3 numbered questions`;

    const result = await callGroq(
      [{ role: 'user', content: prompt }],
      { maxTokens: 120, temperature: 0.6 }
    );

    // Parse "1. ...\n2. ...\n3. ..." format
    const lines = result.split('\n')
      .map(l => l.replace(/^\d+\.\s*/, '').trim())
      .filter(l => l.length > 5 && l.length < 120);

    return lines.slice(0, 3);
  } catch (e) {
    console.warn('Follow-up questions failed (non-fatal):', e.message);
    return [];
  }
};

// ─── sendMessage ──────────────────────────────────────────────────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { content } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    const chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    await Message.create({ chatId, role: 'user', type: 'text', content: content.trim() });

    if (!chat.pdfNames?.length) {
      const bot = await Message.create({
        chatId, role: 'assistant', type: 'text',
        content: 'Please upload a PDF first so I can answer questions about it.',
      });
      await Chat.findByIdAndUpdate(chatId, { $inc: { messageCount: 2 } });
      return res.status(200).json({ message: bot });
    }

    // ── FAISS retrieval ───────────────────────────────────────────────────────
    let chunks = [];
    let sourcePages = [];

    try {
      const result = await queryPDF(chatId, content.trim(), 6);
      if (result.chunks?.length > 0) {
        chunks = result.chunks;
        sourcePages = [...new Set(chunks.map(c => c.page_number))].sort((a, b) => a - b);
      }
    } catch (e) {
      if (e.response?.status === 404) {
        const bot = await Message.create({
          chatId, role: 'assistant', type: 'text',
          content: `The search index for your PDF was lost because the AI service restarted.\n\n**To fix this:** Re-upload your PDF using the **Upload PDF** button above. It will be ready in about a minute.`,
        });
        await Chat.findByIdAndUpdate(chatId, { $inc: { messageCount: 2 } });
        return res.status(200).json({ message: bot });
      }
      console.warn('queryPDF failed:', e.message);
    }

    const formattedContext = chunks.length > 0 ? formatContext(chunks) : null;
    const quickActionSystem = detectQuickAction(content.trim());
    const history = await getHistory(chatId, 8);

    // ── Build prompts ─────────────────────────────────────────────────────────
    let systemPrompt, userMessage;

    if (quickActionSystem) {
      systemPrompt = quickActionSystem;
      userMessage = formattedContext
        ? `Here is the extracted content from the student's PDF (${chat.pdfNames.join(', ')}):\n\n${formattedContext}\n\nGenerate the requested output now.`
        : `The PDF content could not be retrieved. Please ask the student to re-upload their PDF.`;

    } else if (formattedContext) {
      systemPrompt = `You are StudyMate, an expert AI study assistant helping a student understand their study material.

The student has uploaded: **${chat.pdfNames.join(', ')}**

You have been given the most relevant excerpts from their PDF (marked with page numbers). Your job:
- Answer the student's question accurately and in **as much detail as needed**
- If it's a simple factual question, be concise. If it's a conceptual question, explain thoroughly with examples
- Use markdown formatting: **bold** for key terms, headings for structure, bullet points for lists
- Reference page numbers naturally when relevant, e.g. "As covered on page 5…"
- If the excerpts don't fully answer the question, answer from general knowledge and note it
- Never say "I don't have the PDF" — you have the extracted content below
- Be educational and encouraging — this is a study tool`;

      userMessage = `Relevant content from the PDF:\n\n${formattedContext}\n\n---\n\nStudent's question: ${content.trim()}`;

    } else {
      systemPrompt = `You are StudyMate, an expert AI study assistant. The student has uploaded "${chat.pdfNames.join(', ')}" but the relevant content could not be retrieved right now. Answer helpfully from general knowledge and suggest re-uploading the PDF if needed.`;
      userMessage = content.trim();
    }

    const groqMessages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(0, -1),
      { role: 'user', content: userMessage },
    ];

    // ── Call Groq for the main answer ─────────────────────────────────────────
    let answer = '';

    if (!process.env.GROQ_API_KEY) {
      answer = formattedContext
        ? `Based on your PDF (pages ${sourcePages.join(', ')}):\n\n${chunks[0]?.text?.substring(0, 600) || ''}`
        : 'Add GROQ_API_KEY to server/.env — get a free key at console.groq.com';
    } else {
      try {
        answer = await callGroq(groqMessages, { maxTokens: 2048, temperature: 0.4 });
      } catch {
        answer = formattedContext
          ? `Based on your PDF:\n\n${chunks[0]?.text?.substring(0, 600) || ''}`
          : 'AI service is temporarily unavailable. Please try again.';
      }
    }

    // ── NEXT-1: Generate follow-up questions in parallel with saving ──────────
    // Only for regular Q&A — not for quick actions (notes/quiz/etc.)
    let followUpQuestions = [];
    if (process.env.GROQ_API_KEY && !quickActionSystem && answer.length > 50) {
      followUpQuestions = await generateFollowUpQuestions(content.trim(), answer, formattedContext);
    }

    // ── Save assistant message with sourcePages + followUpQuestions ───────────
    const bot = await Message.create({
      chatId,
      role: 'assistant',
      type: 'text',
      content: answer,
      metadata: {
        sourcePages,
        // NEXT-1: store follow-up questions on the message metadata
        // Frontend reads msg.metadata.followUpQuestions and renders them
        followUpQuestions,
      },
    });

    await Chat.findByIdAndUpdate(chatId, { $inc: { messageCount: 2 } });
    res.status(200).json({ message: bot });

  } catch (err) {
    console.error('sendMessage error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── NEXT-3: GET /chats/:chatId/page/:pageNumber ──────────────────────────────
// Returns the raw text of a specific page from the FAISS chunks.pkl via Python.
exports.getPageContent = async (req, res) => {
  try {
    const { chatId, pageNumber } = req.params;
    const page = parseInt(pageNumber, 10);

    if (isNaN(page) || page < 1) {
      return res.status(400).json({ message: 'Invalid page number' });
    }

    const chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    // Query Python service for all chunks on this page
    const { getPageChunks } = require('../services/pythonService');
    const result = await getPageChunks(chatId, page);

    // Concatenate all chunk texts for this page
    const text = (result.chunks || [])
      .map(c => c.text)
      .join('\n\n')
      .trim();

    res.status(200).json({
      page,
      text: text || 'No text content found for this page.',
      chunkCount: result.chunks?.length || 0,
    });
  } catch (err) {
    console.error('getPageContent error:', err.message);
    // If index is gone, return graceful message
    if (err.response?.status === 404) {
      return res.status(200).json({
        page: parseInt(req.params.pageNumber),
        text: 'Page content is unavailable — the PDF index may have been cleared. Re-upload your PDF to restore it.',
        chunkCount: 0,
      });
    }
    res.status(500).json({ message: 'Server error' });
  }
};
