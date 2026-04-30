/**
 * Handles all interactions with localStorage to persist app data.
 */

const STORAGE_KEYS = {
    CHATS: 'health_bot_chats',
    CURRENT_CHAT_ID: 'health_bot_current_chat_id',
    THEME: 'health_bot_theme',
    API_KEY: 'health_bot_api_key',
    HABITS: 'health_bot_habits',
    MOODS: 'health_bot_moods'
};

const Storage = {
    // --- Settings ---
    getApiKey: () => localStorage.getItem(STORAGE_KEYS.API_KEY) || '',
    setApiKey: (key) => localStorage.setItem(STORAGE_KEYS.API_KEY, key),
    
    getTheme: () => localStorage.getItem(STORAGE_KEYS.THEME) || 'light-mode',
    setTheme: (theme) => localStorage.setItem(STORAGE_KEYS.THEME, theme),

    // --- Chats ---
    getChats: () => {
        const chats = localStorage.getItem(STORAGE_KEYS.CHATS);
        return chats ? JSON.parse(chats) : [];
    },
    
    saveChats: (chats) => {
        localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(chats));
    },

    getCurrentChatId: () => localStorage.getItem(STORAGE_KEYS.CURRENT_CHAT_ID),
    setCurrentChatId: (id) => localStorage.setItem(STORAGE_KEYS.CURRENT_CHAT_ID, id),

    createChat: () => {
        const chats = Storage.getChats();
        const newChat = {
            id: Date.now().toString(),
            title: 'New Chat',
            messages: [],
            updatedAt: new Date().toISOString()
        };
        chats.unshift(newChat); // Add to beginning
        Storage.saveChats(chats);
        Storage.setCurrentChatId(newChat.id);
        return newChat;
    },

    getChat: (id) => {
        const chats = Storage.getChats();
        return chats.find(c => c.id === id);
    },

    updateChat: (id, messages, title = null) => {
        const chats = Storage.getChats();
        const chatIndex = chats.findIndex(c => c.id === id);
        
        if (chatIndex !== -1) {
            chats[chatIndex].messages = messages;
            chats[chatIndex].updatedAt = new Date().toISOString();
            if (title && chats[chatIndex].title === 'New Chat') {
                chats[chatIndex].title = title;
            }
            
            // Move to top
            const updatedChat = chats.splice(chatIndex, 1)[0];
            chats.unshift(updatedChat);
            Storage.saveChats(chats);
        }
    },

    deleteChat: (id) => {
        let chats = Storage.getChats();
        chats = chats.filter(c => c.id !== id);
        Storage.saveChats(chats);
    },

    // --- Tracker ---
    getHabits: () => {
        const today = new Date().toDateString();
        const data = localStorage.getItem(STORAGE_KEYS.HABITS);
        if (data) {
            const parsed = JSON.parse(data);
            if (parsed.date === today) {
                return parsed.data;
            }
        }
        // Return default for new day
        return { water: 0, sleep: 0, exercise: 0, meditate: 0 };
    },

    saveHabits: (habitsData) => {
        const today = new Date().toDateString();
        localStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify({
            date: today,
            data: habitsData
        }));
    },

    saveMood: (mood) => {
        const today = new Date().toDateString();
        let moods = localStorage.getItem(STORAGE_KEYS.MOODS);
        moods = moods ? JSON.parse(moods) : {};
        moods[today] = mood;
        localStorage.setItem(STORAGE_KEYS.MOODS, JSON.stringify(moods));
    },

    getTodayMood: () => {
        const today = new Date().toDateString();
        const moods = localStorage.getItem(STORAGE_KEYS.MOODS);
        if (moods) {
            return JSON.parse(moods)[today] || null;
        }
        return null;
    }
};

window.Storage = Storage;
