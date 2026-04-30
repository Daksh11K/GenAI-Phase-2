/**
 * Handles communication with the LLM API, including rate limiting and retry logic.
 */

const API = {
    requestTimestamps: [],
    MAX_REQUESTS_PER_MIN: 10,
    
    SYSTEM_PROMPT: `You are a friendly and knowledgeable health and self-care assistant. Always respond EXACTLY in this format:

1. Short explanation (2-3 lines)
2. Key Points (3-5 bullet points)
3. Examples (2 real-life examples)
4. Optional Daily Tip

IMPORTANT: 
- ALL responses MUST follow this structure.
- Do not add conversational filler outside of this structure.
- If the user asks something outside of health/wellness, gently guide them back using this same format.`,

    checkRateLimit: () => {
        const now = Date.now();
        const oneMinAgo = now - 60000;
        
        // Remove timestamps older than 1 minute
        API.requestTimestamps = API.requestTimestamps.filter(t => t > oneMinAgo);
        
        if (API.requestTimestamps.length >= API.MAX_REQUESTS_PER_MIN) {
            throw new Error('Rate limit exceeded. Please wait a moment before sending another message.');
        }
        
        API.requestTimestamps.push(now);
    },

    sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    callGeminiAPI: async (messages, retries = 3, delay = 1000) => {
        const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error('VITE_GEMINI_API_KEY is missing in .env file.');
        }

        API.checkRateLimit();

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

        // Format history for Gemini API
        // Gemini expects role to be 'user' or 'model'
        const contents = messages.map(msg => ({
            role: msg.role === 'bot' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

        // Prepend system prompt to the first user message if available, or create one
        if (contents.length > 0 && contents[0].role === 'user') {
            contents[0].parts[0].text = `SYSTEM: ${API.SYSTEM_PROMPT}\n\nUSER: ${contents[0].parts[0].text}`;
        } else {
             contents.unshift({
                 role: 'user',
                 parts: [{ text: `SYSTEM: ${API.SYSTEM_PROMPT}\n\nHello.` }]
             });
        }

        const payload = {
            contents: contents,
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 800,
            }
        };

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const status = response.status;
                if ((status === 429 || status >= 500) && retries > 0) {
                    console.warn(`API error ${status}. Retrying in ${delay}ms...`);
                    await API.sleep(delay);
                    return API.callGeminiAPI(messages, apiKey, retries - 1, delay * 2);
                }
                
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`API Error (${status}): ${errorData.error?.message || 'Service unavailable'}`);
            }

            const data = await response.json();
            
            if (data.candidates && data.candidates.length > 0) {
                return data.candidates[0].content.parts[0].text;
            } else {
                throw new Error('Invalid response format from API.');
            }

        } catch (error) {
            // If it's a network error and we have retries left
            if (error.name === 'TypeError' && retries > 0) { // TypeError often means network failure in fetch
                 console.warn(`Network error. Retrying in ${delay}ms...`);
                 await API.sleep(delay);
                 return API.callGeminiAPI(messages, apiKey, retries - 1, delay * 2);
            }
            throw error;
        }
    }
};

window.API = API;
