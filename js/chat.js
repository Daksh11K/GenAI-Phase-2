/**
 * Handles core chat logic: memory, safety checks, message formatting, and sending.
 */

const Chat = {
    CONTEXT_LIMIT: 10, // Number of past messages to send for context
    
    // High-risk keywords for safety check
    SAFETY_KEYWORDS: [
        'chest pain', 'heart attack', 'suicide', 'kill myself', 
        'end my life', 'can\'t breathe', 'severe bleeding', 'overdose'
    ],
    
    SAFETY_RESPONSE: "<p><b>⚠️ Safety Alert</b></p><p>Please seek immediate professional medical help or call your local emergency services (e.g., 911). This chatbot is for general wellness information and cannot handle medical emergencies or mental health crises.</p>",

    checkSafety: (message) => {
        const lowerMsg = message.toLowerCase();
        return Chat.SAFETY_KEYWORDS.some(keyword => lowerMsg.includes(keyword));
    },

    formatResponse: (rawText) => {
        // We will do a robust but simple markdown-to-html conversion
        // focusing on the requested structured output.
        
        let html = rawText;

        // Escape basic HTML tags to prevent injection (though API output should be safe)
        html = html.replace(/</g, "&lt;").replace(/>/g, "&gt;");

        // Convert bold: **text** -> <b>text</b>
        html = html.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

        // Convert lists: * item or - item -> <li>item</li>
        // We'll wrap consecutive <li> elements in <ul> later
        html = html.replace(/^[*-]\s+(.+)$/gm, '<li>$1</li>');
        
        // Convert numbered lists: 1. item -> <li>item</li> (if they look like list items)
        // Since sections might be numbered "1. Short explanation", we'll only target typical bullet lengths
        // Actually, it's safer to only convert * or - to bullets to preserve section headers.

        // Wrap <li> elements in <ul>
        html = html.replace(/(<li>.*<\/li>(?:\n<li>.*<\/li>)*)/gm, '<ul>$1</ul>');

        // Convert remaining double line breaks to paragraphs
        html = html.split(/\\n\\n+/).map(p => {
            if (p.startsWith('<ul>') || p.startsWith('<p>')) return p; // Already formatted
            return `<p>${p.replace(/\\n/g, '<br>')}</p>`;
        }).join('');

        // Highlight standard section headers based on the prompt
        html = html.replace(/<p>(?:(?:[1-4]\.\s*)|\*\*|<b>)?(?:Key Points|Examples|Daily Tip):?(?:<\/b>|\*\*)?<\/p>/gi, match => {
            const cleanText = match.replace(/<[^>]+>/g, '').replace(/[0-4]\.\s*/, '');
            return `<b>${cleanText}</b>`;
        });

        return html;
    },

    sendMessage: async (content, uiCallback) => {
        // 1. Perform safety check
        if (Chat.checkSafety(content)) {
            // Simulate brief delay for realism
            await API.sleep(500);
            return {
                role: 'bot',
                content: Chat.SAFETY_RESPONSE,
                raw: Chat.SAFETY_RESPONSE
            };
        }

        const chatId = Storage.getCurrentChatId();
        let chat = Storage.getChat(chatId);
        
        if (!chat) {
            chat = Storage.createChat();
        }

        // Add user message to history
        const userMsg = { role: 'user', content: content };
        chat.messages.push(userMsg);
        
        // If this is the first message, generate a title
        if (chat.messages.length === 1 || chat.title === 'New Chat') {
            chat.title = content.substring(0, 30) + (content.length > 30 ? '...' : '');
        }
        
        Storage.updateChat(chat.id, chat.messages, chat.title);
        
        // Get context (last N messages)
        const contextMessages = chat.messages.slice(-Chat.CONTEXT_LIMIT);

        try {
            // 2. Call API
            const rawResponse = await API.callGeminiAPI(contextMessages);
            
            // 3. Parse formatted output
            const formattedHTML = Chat.formatResponse(rawResponse);
            
            const botMsg = { 
                role: 'bot', 
                content: formattedHTML, // We save HTML content for display
                raw: rawResponse // We save raw text for context memory to feed back to LLM
            };

            // Save to storage
            chat.messages.push(botMsg);
            Storage.updateChat(chat.id, chat.messages);
            
            return botMsg;

        } catch (error) {
            console.error("Chat API Error:", error);
            // Return error message without saving to history so user can retry
            chat.messages.pop(); // Remove the user message from saved history on failure
            Storage.updateChat(chat.id, chat.messages);
            
            return {
                role: 'bot',
                content: `<p style="color: #ef4444;"><b>Service Error:</b> ${error.message || 'Service is busy, please try again in a few seconds.'}</p>`,
                isError: true
            };
        }
    }
};

window.Chat = Chat;
