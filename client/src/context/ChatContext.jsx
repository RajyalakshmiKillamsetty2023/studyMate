import { createContext, useContext, useState, useCallback, useRef } from 'react';
import {
  getChatsAPI, createChatAPI, deleteChatAPI,
  renameChatAPI, getMessagesAPI, getPDFStatusAPI
} from '../api/chat';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // BUG-2 FIX: pendingTopicMessage holds a topic string that Sidebar clicked.
  // ChatWindow reads this ref and fires handleSend, then clears it.
  // This avoids prop-drilling handleSend across sibling components.
  const pendingTopicMessage = useRef(null);

  // Track polling intervals so we can clear them
  const pollingRefs = useRef({});

  const fetchChats = useCallback(async () => {
    try {
      setLoadingChats(true);
      const res = await getChatsAPI();
      setChats(res.data.chats || []);
    } catch (e) {
      console.error('fetchChats error:', e);
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const openChat = useCallback(async (chatId) => {
    try {
      setActiveChatId(chatId);
      setLoadingMessages(true);
      const res = await getMessagesAPI(chatId);
      setMessages(res.data.messages || []);

      // Re-fetch chats to get latest topics/summary
      const chatsRes = await getChatsAPI();
      const updatedChats = chatsRes.data.chats || [];
      setChats(updatedChats);

      const chat = updatedChats.find(c => c._id === chatId);
      setTopics(chat?.topics || []);
    } catch (e) {
      console.error('openChat error:', e);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const createChat = useCallback(async (name) => {
    const res = await createChatAPI({ name });
    const newChat = res.data.chat;
    setChats(prev => [newChat, ...prev]);
    return newChat;
  }, []);

  const deleteChat = useCallback(async (chatId) => {
    if (pollingRefs.current[chatId]) {
      clearInterval(pollingRefs.current[chatId]);
      delete pollingRefs.current[chatId];
    }

    await deleteChatAPI(chatId);
    setChats(prev => prev.filter(c => c._id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
      setTopics([]);
    }
  }, [activeChatId]);

  const addMessage = useCallback((msg) => {
    setMessages(prev => [...prev, msg]);
  }, []);

  const updateChatTopics = useCallback((chatId, newTopics, summary, suggestedQuestions) => {
    setChats(prev => prev.map(c =>
      c._id === chatId
        ? { ...c, topics: newTopics, summary, suggestedQuestions }
        : c
    ));
    if (activeChatId === chatId) setTopics(newTopics);
  }, [activeChatId]);

  // BUG-2 FIX: Sidebar calls this when a topic chip is clicked.
  // ChatWindow reads pendingTopicMessage via the context and fires the send.
  const sendTopicMessage = useCallback((topic) => {
    pendingTopicMessage.current = `Tell me about "${topic}"`;
  }, []);

  const consumeTopicMessage = useCallback(() => {
    const msg = pendingTopicMessage.current;
    pendingTopicMessage.current = null;
    return msg;
  }, []);

  // ─── PDF status polling ───────────────────────────────────────────────────
  const startPollingStatus = useCallback((chatId) => {
    if (pollingRefs.current[chatId]) return;

    const intervalId = setInterval(async () => {
      try {
        const res = await getPDFStatusAPI(chatId);
        const { status, chat: updatedChat } = res.data;

        if (status === 'ready' || status === 'error') {
          clearInterval(pollingRefs.current[chatId]);
          delete pollingRefs.current[chatId];

          if (status === 'ready' && updatedChat) {
            setChats(prev => prev.map(c =>
              c._id === chatId ? { ...c, ...updatedChat, status: 'ready' } : c
            ));

            setActiveChatId(prev => {
              if (prev === chatId) {
                getMessagesAPI(chatId)
                  .then(r => setMessages(r.data.messages || []))
                  .catch(console.error);
                setTopics(updatedChat.topics || []);
              }
              return prev;
            });
          }
        } else {
          setChats(prev => prev.map(c =>
            c._id === chatId ? { ...c, status } : c
          ));
        }
      } catch (e) {
        console.error('polling error:', e);
      }
    }, 4000);

    pollingRefs.current[chatId] = intervalId;
  }, []);

  return (
    <ChatContext.Provider value={{
      chats, activeChatId, messages, topics,
      loadingChats, loadingMessages,
      fetchChats, openChat, createChat, deleteChat,
      addMessage, updateChatTopics, setMessages,
      startPollingStatus,
      // BUG-2 FIX: topic click bridge
      sendTopicMessage, consumeTopicMessage,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);