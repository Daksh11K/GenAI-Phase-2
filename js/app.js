/**
 * Main application orchestrator.
 */

const App = {
    init: () => {
        UI.init();
        Tracker.init();

        // 1. Load initial state
        const chats = Storage.getChats();
        if (chats.length === 0) {
            Storage.createChat();
        }
        
        let currentChatId = Storage.getCurrentChatId();
        if (!currentChatId || !Storage.getChat(currentChatId)) {
            currentChatId = chats.length > 0 ? chats[0].id : Storage.createChat().id;
            Storage.setCurrentChatId(currentChatId);
        }

        App.loadChat(currentChatId);

        // 2. Event Listeners
        App.bindEvents();
    },

    loadChat: (chatId) => {
        Storage.setCurrentChatId(chatId);
        const chat = Storage.getChat(chatId);
        
        UI.renderChatsList(chatId);
        
        if (chat) {
            UI.renderMessages(chat.messages);
        } else {
            UI.renderMessages([]);
        }
    },

    handleSend: async (content) => {
        if (!content || !content.trim()) return;

        // Display user message immediately
        UI.appendMessage({ role: 'user', content: content });
        UI.clearInput();
        
        // Show typing indicator
        UI.showTypingIndicator();

        // Send to API
        const botMsg = await Chat.sendMessage(content);

        // Hide typing indicator and append bot response
        UI.hideTypingIndicator();
        UI.appendMessage(botMsg);
        
        // Refresh sidebar to update titles
        UI.renderChatsList(Storage.getCurrentChatId());
    },

    bindEvents: () => {
        // --- Form Submit ---
        UI.elements.chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = UI.elements.userInput.value;
            App.handleSend(val);
        });

        UI.elements.userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const val = UI.elements.userInput.value;
                App.handleSend(val);
            }
        });

        // --- Quick Suggestions ---
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const query = btn.getAttribute('data-query');
                App.handleSend(query);
            });
        });

        // --- Sidebar & Navigation ---
        document.getElementById('new-chat-btn').addEventListener('click', () => {
            const newChat = Storage.createChat();
            App.loadChat(newChat.id);
            if (window.innerWidth <= 768) {
                UI.elements.sidebar.classList.remove('open');
            }
        });

        UI.elements.themeToggleBtn.addEventListener('click', UI.toggleTheme);
        
        UI.elements.menuBtn.addEventListener('click', () => {
            UI.elements.sidebar.classList.add('open');
        });
        
        UI.elements.closeSidebarBtn.addEventListener('click', () => {
            UI.elements.sidebar.classList.remove('open');
        });

        // --- Modals ---
        document.getElementById('tracker-btn').addEventListener('click', () => {
            Tracker.updateUI();
            UI.openModal('tracker-modal');
        });

        document.getElementById('mood-btn').addEventListener('click', () => {
            UI.openModal('mood-modal');
        });

        // --- Habit Controls ---
        document.querySelectorAll('.plus-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const habit = btn.getAttribute('data-habit');
                Tracker.updateHabit(habit, 1);
            });
        });

        document.querySelectorAll('.minus-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const habit = btn.getAttribute('data-habit');
                Tracker.updateHabit(habit, -1);
            });
        });

        // --- Mood Controls ---
        document.querySelectorAll('.mood-option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const mood = btn.getAttribute('data-mood');
                Tracker.setMood(mood);
                UI.closeModal('mood-modal');
                // Optional: Provide a quick chat response based on mood
                const moodResponses = {
                    happy: "I'm so glad to hear you're feeling happy! Keep that positive energy going.",
                    okay: "Feeling okay is perfectly fine. What can I do to make your day even better?",
                    stressed: "I'm sorry you're feeling stressed. Try taking a deep breath, or ask me for some quick relaxation techniques.",
                    low: "I'm sorry you're feeling low. Remember to be kind to yourself today. Let me know if you want to talk or need a gentle activity suggestion."
                };
                
                // Append without saving to history just as a nice UI touch, or send it as a real prompt
                // Here we just show it directly
                UI.appendMessage({ role: 'bot', content: `<p><b>Mood logged: ${mood}</b></p><p>${moodResponses[mood]}</p>` });
            });
        });
    }
};

window.App = App;

// Initialize on DOM Load
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
