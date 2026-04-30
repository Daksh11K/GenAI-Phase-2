/**
 * Handles all DOM manipulations, rendering, and animations.
 */

const UI = {
    elements: {
        sidebar: document.getElementById('sidebar'),
        menuBtn: document.getElementById('menu-btn'),
        closeSidebarBtn: document.getElementById('close-sidebar-btn'),
        chatHistoryList: document.getElementById('chat-history-list'),
        themeToggleBtn: document.getElementById('theme-toggle-btn'),
        
        chatContainer: document.getElementById('chat-container'),
        messagesWrapper: document.getElementById('messages-wrapper'),
        welcomeScreen: document.getElementById('welcome-screen'),
        typingIndicator: document.getElementById('typing-indicator'),
        
        chatForm: document.getElementById('chat-form'),
        userInput: document.getElementById('user-input'),
        sendBtn: document.getElementById('send-btn'),
        
        // Modals
        trackerModal: document.getElementById('tracker-modal'),
        moodModal: document.getElementById('mood-modal')
    },

    init: () => {
        // Apply saved theme
        const savedTheme = Storage.getTheme();
        if (savedTheme === 'dark-mode') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }


        // Auto-resize textarea
        UI.elements.userInput.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
            if (this.value.trim() === '') {
                UI.elements.sendBtn.disabled = true;
            } else {
                UI.elements.sendBtn.disabled = false;
            }
        });

        // Modals closure
        document.querySelectorAll('.close-modal-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.add('hidden');
            });
        });
        
        // Close modal on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.add('hidden');
            });
        });
    },

    toggleTheme: () => {
        const body = document.body;
        body.classList.toggle('dark-mode');
        const theme = body.classList.contains('dark-mode') ? 'dark-mode' : 'light-mode';
        Storage.setTheme(theme);
    },

    openModal: (modalId) => {
        document.getElementById(modalId).classList.remove('hidden');
    },

    closeModal: (modalId) => {
        document.getElementById(modalId).classList.add('hidden');
    },

    scrollToBottom: () => {
        UI.elements.chatContainer.scrollTop = UI.elements.chatContainer.scrollHeight;
    },

    showTypingIndicator: () => {
        UI.elements.typingIndicator.classList.remove('hidden');
        UI.scrollToBottom();
    },

    hideTypingIndicator: () => {
        UI.elements.typingIndicator.classList.add('hidden');
    },

    renderChatsList: (currentChatId) => {
        const chats = Storage.getChats();
        const list = UI.elements.chatHistoryList;
        list.innerHTML = '';

        chats.forEach(chat => {
            const el = document.createElement('div');
            el.className = `chat-history-item ${chat.id === currentChatId ? 'active' : ''}`;
            el.innerHTML = `<i class="far fa-comment-alt"></i> ${chat.title}`;
            el.addEventListener('click', () => {
                window.App.loadChat(chat.id);
                if (window.innerWidth <= 768) {
                    UI.elements.sidebar.classList.remove('open');
                }
            });
            list.appendChild(el);
        });
    },

    appendMessage: (message) => {
        UI.elements.welcomeScreen.classList.add('hidden');
        UI.elements.messagesWrapper.classList.remove('hidden');

        const msgEl = document.createElement('div');
        msgEl.className = `message ${message.role}`;
        
        const avatarIcon = message.role === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-heartbeat"></i>';
        
        msgEl.innerHTML = `
            <div class="avatar">${avatarIcon}</div>
            <div class="msg-content">${message.content}</div>
        `;
        
        UI.elements.messagesWrapper.appendChild(msgEl);
        UI.scrollToBottom();
    },

    renderMessages: (messages) => {
        UI.elements.messagesWrapper.innerHTML = '';
        if (messages && messages.length > 0) {
            UI.elements.welcomeScreen.classList.add('hidden');
            UI.elements.messagesWrapper.classList.remove('hidden');
            messages.forEach(msg => UI.appendMessage(msg));
        } else {
            UI.elements.welcomeScreen.classList.remove('hidden');
            UI.elements.messagesWrapper.classList.add('hidden');
        }
    },

    clearInput: () => {
        UI.elements.userInput.value = '';
        UI.elements.userInput.style.height = 'auto';
        UI.elements.sendBtn.disabled = true;
    }
};

window.UI = UI;
