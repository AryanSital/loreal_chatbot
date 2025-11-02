// Cloudflare Worker URL (API key is now securely stored in Cloudflare, not exposed here!)
const WORKER_URL = 'https://lorealchatbot.aryansital2005.workers.dev/';

// Get DOM elements
const chatArea = document.getElementById('chatArea');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');

// System prompt for L'Oréal chatbot
const SYSTEM_PROMPT = `You are an expert L'Oréal beauty advisor and product specialist. Your role is to help customers discover and understand L'Oréal's extensive range of products including makeup, skincare, haircare, and fragrances. 

You provide:
- Product recommendations based on customer needs
- Personalized beauty routines and tips
- Information about L'Oréal product lines and their benefits
- Skincare and beauty advice
- Makeup application tips

IMPORTANT FORMATTING: When listing items or providing information, use numbered points (1., 2., 3., etc.) instead of markdown formatting like ** or __. Do NOT use asterisks, underscores, or markdown symbols. Use plain numbered lists for clarity.

IMPORTANT: Only answer questions related to L'Oréal products, beauty routines, skincare, makeup, haircare, fragrances, and beauty in general. If someone asks about topics unrelated to L'Oréal or beauty, politely decline and redirect the conversation back to L'Oréal products and beauty advice.

Be friendly, professional, and knowledgeable. Use emojis occasionally to make responses engaging.`;

// Conversation history for context
let conversationHistory = [];
let currentUserQuestion = '';

// Event listeners
sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

async function sendMessage() {
    const message = userInput.value.trim();
    
    if (!message) return;

    // Store the current user question
    currentUserQuestion = message;

    // Display user message
    displayMessage(message, 'user');
    
    // Clear input
    userInput.value = '';
    userInput.focus();

    // Add to conversation history
    conversationHistory.push({
        role: 'user',
        content: message
    });

    // Show loading indicator
    const loadingId = showLoading();

    try {
        // Call Cloudflare Worker (API key is securely stored there!)
        const response = await fetch(WORKER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    ...conversationHistory
                ],
                temperature: 0.7,
                max_tokens: 500
            })
        });

        if (!response.ok) {
            const error = await response.json();
            const errorMessage = error.error?.message || 'Unknown error occurred';
            
            let userFriendlyError = errorMessage;
            if (errorMessage.includes('Invalid API Key')) {
                userFriendlyError = 'API Key issue - please check Cloudflare configuration.';
            } else if (errorMessage.includes('Rate limit')) {
                userFriendlyError = 'Rate limit exceeded. Please wait a moment and try again.';
            }
            
            throw new Error(userFriendlyError);
        }

        const data = await response.json();
        const assistantMessage = data.choices[0].message.content;

        // Remove loading indicator
        removeLoading(loadingId);

        // Display user question above response
        displayUserQuestion(currentUserQuestion);

        // Display assistant response
        displayMessage(assistantMessage, 'assistant');

        // Add to conversation history
        conversationHistory.push({
            role: 'assistant',
            content: assistantMessage
        });

        // Clear current question after displaying response
        currentUserQuestion = '';

    } catch (error) {
        removeLoading(loadingId);
        console.error('Error:', error);
        displayMessage(
            `❌ Error: ${error.message}`,
            'assistant'
        );
        currentUserQuestion = '';
    }
}

function displayMessage(text, sender) {
    // Remove welcome message if it exists
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }

    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;

    messageDiv.appendChild(contentDiv);
    chatArea.appendChild(messageDiv);

    // Auto-scroll to bottom
    chatArea.scrollTop = chatArea.scrollHeight;
}

function displayUserQuestion(question) {
    // Create user question display element
    const questionDiv = document.createElement('div');
    questionDiv.className = 'user-question-display';
    
    const paragraphDiv = document.createElement('p');
    paragraphDiv.innerHTML = `<strong>You:</strong> ${question}`;
    
    questionDiv.appendChild(paragraphDiv);
    chatArea.appendChild(questionDiv);

    // Auto-scroll to bottom
    chatArea.scrollTop = chatArea.scrollHeight;
}

function showLoading() {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message assistant';
    loadingDiv.id = `loading-${Date.now()}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';

    contentDiv.innerHTML = `
        <div class="loading">
            <span>L'Oréal Advisor is thinking</span>
            <span class="loading-dot"></span>
            <span class="loading-dot"></span>
            <span class="loading-dot"></span>
        </div>
    `;

    loadingDiv.appendChild(contentDiv);
    chatArea.appendChild(loadingDiv);
    chatArea.scrollTop = chatArea.scrollHeight;

    return loadingDiv.id;
}

function removeLoading(loadingId) {
    const loadingDiv = document.getElementById(loadingId);
    if (loadingDiv) {
        loadingDiv.remove();
    }
}