// Chat application JavaScript

class StudyAssistantChat {
    constructor() {
        this.apiUrl = "https://study-assistant.h5p.platform.ma-hb.com/query/";
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.sendButton = document.getElementById('sendButton');
        this.testButton = document.getElementById('testButton');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.studentIdInput = document.getElementById('studentId');
        this.gradeSelect = document.getElementById('grade');
        this.subjectSelect = document.getElementById('subject');
        this.languageHint = document.getElementById('languageHint');
    }

    bindEvents() {
        this.sendButton.addEventListener('click', () => this.sendMessage());
        this.testButton.addEventListener('click', () => this.testAPI());
        this.subjectSelect.addEventListener('change', () => this.updateLanguageHint());
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Initialize language hint
        this.updateLanguageHint();
    }

    updateLanguageHint() {
        const subject = this.subjectSelect.value;
        const hints = {
            'Arabe': {
                placeholder: 'اكتب سؤالك باللغة العربية...',
                hint: '💡 اسأل باللغة العربية',
                direction: 'rtl'
            },
            'Français': {
                placeholder: 'Écrivez votre question en français...',
                hint: '💡 Posez votre question en français',
                direction: 'ltr'
            },
            'Physique_et_Chimie': {
                placeholder: 'Écrivez votre question en français...',
                hint: '💡 Posez votre question en français',
                direction: 'ltr'
            },
            'Mathématiques': {
                placeholder: 'Écrivez votre question en français...',
                hint: '💡 Posez votre question en français',
                direction: 'ltr'
            }
        };

        const config = hints[subject] || hints['Arabe'];
        this.messageInput.placeholder = config.placeholder;
        this.messageInput.dir = config.direction;
        this.languageHint.innerHTML = config.hint;
    }

    async sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message) return;

        // Disable input while processing
        this.setInputState(false);
        
        // Add user message to chat
        this.addMessage(message, 'user');
        
        // Clear input
        this.messageInput.value = '';

        try {
            // Show typing indicator
            this.showTypingIndicator(true);

            // Prepare API request - match exact format from Python example
            const requestData = {
                studentId: this.studentIdInput.value.toString(),
                grade: this.gradeSelect.value,
                subject: this.subjectSelect.value,
                query_request: `{"query": "${message.replace(/"/g, '\\"')}", "timestamp": "${Date.now()}"}`
            };

            // Make API call
            const response = await this.callAPI(requestData);

            // Hide typing indicator and add assistant response
            this.showTypingIndicator(false);
            this.addMessage(response, 'assistant');
            
        } catch (error) {
            console.error('Error:', error);
            this.showTypingIndicator(false);
            this.addMessage(
                'عذراً، حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.',
                'error'
            );
        } finally {
            // Re-enable input
            this.setInputState(true);
            this.messageInput.focus();
        }
    }

    async testAPI() {
        // Simple connection test without predefined questions
        this.setInputState(false);
        this.showLoading(true);

        try {
            this.addMessage('اختبار الاتصال بالـ API...', 'user');

            // Just test the connection with a simple query
            const subject = this.subjectSelect.value;
            const simpleQuery = subject === 'Arabe' ? 'مرحبا' : 'Bonjour';

            const testData = {
                studentId: this.studentIdInput.value,
                grade: this.gradeSelect.value,
                subject: subject,
                query_request: `{"query": "${simpleQuery}"}`
            };

            const response = await this.callAPI(testData);
            this.addMessage('✅ الاتصال يعمل بشكل صحيح! يمكنك الآن طرح أسئلتك.', 'assistant');

        } catch (error) {
            console.error('Test Error:', error);
            this.addMessage(
                `❌ خطأ في الاتصال: ${error.message}`,
                'error'
            );
        } finally {
            this.showLoading(false);
            this.setInputState(true);
        }
    }

    async callAPI(data) {
        console.log('🔍 Sending request:', data); // Debug log
        console.log('📝 Query being sent:', data.query_request); // Debug the actual query

        // Create FormData instead of JSON
        const formData = new FormData();
        formData.append('studentId', data.studentId);
        formData.append('grade', data.grade);
        formData.append('subject', data.subject);
        formData.append('query_request', data.query_request);

        console.log('📤 FormData entries:');
        for (let [key, value] of formData.entries()) {
            console.log(key, value);
        }

        const response = await fetch(this.apiUrl, {
            method: 'POST',
            body: formData // Send as FormData, no Content-Type header needed
        });

        console.log('Response status:', response.status); // Debug log

        if (!response.ok) {
            const errorText = await response.text();
            console.log('Error response:', errorText); // Debug log
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log('📥 Full API Response:', result); // Debug log
        console.log('💬 Response text:', result.response); // Debug the actual response

        // Extract the actual response text from the API response
        // Based on your screenshot, it looks like the response is in "response" field
        if (result.response) {
            return result.response;
        } else if (result.answer) {
            return result.answer;
        } else if (result.message) {
            return result.message;
        } else if (typeof result === 'string') {
            return result;
        } else {
            return JSON.stringify(result, null, 2);
        }
    }

    addMessage(text, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        
        const textDiv = document.createElement('div');
        textDiv.textContent = text;
        textDiv.dir = this.isArabic(text) ? 'rtl' : 'ltr';
        
        const timestampDiv = document.createElement('div');
        timestampDiv.className = 'timestamp';
        timestampDiv.textContent = new Date().toLocaleTimeString('ar-SA', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        messageDiv.appendChild(textDiv);
        messageDiv.appendChild(timestampDiv);
        
        this.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
    }

    isArabic(text) {
        const arabicRegex = /[\u0600-\u06FF\u0750-\u077F]/;
        return arabicRegex.test(text);
    }

    scrollToBottom() {
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    setInputState(enabled) {
        this.messageInput.disabled = !enabled;
        this.sendButton.disabled = !enabled;
        
        if (enabled) {
            this.sendButton.textContent = 'إرسال';
        } else {
            this.sendButton.textContent = 'جاري الإرسال...';
        }
    }

    showLoading(show) {
        if (show) {
            this.loadingIndicator.classList.remove('hidden');
        } else {
            this.loadingIndicator.classList.add('hidden');
        }
    }

    showTypingIndicator(show) {
        const existingIndicator = document.querySelector('.typing-indicator');

        if (show && !existingIndicator) {
            const typingDiv = document.createElement('div');
            typingDiv.className = 'typing-indicator';
            typingDiv.innerHTML = `
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            `;
            this.chatMessages.appendChild(typingDiv);
            this.scrollToBottom();
        } else if (!show && existingIndicator) {
            existingIndicator.remove();
        }
    }
}

// Initialize the chat application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new StudyAssistantChat();
});

// Add some example queries for testing
const exampleQueries = [
    "لخص العولمة",
    "ما هي أهمية الرياضيات؟",
    "اشرح لي قواعد اللغة العربية",
    "ما هي فوائد القراءة؟"
];

// Optional: Add example queries as suggestions
function addExampleQueries() {
    const chatMessages = document.getElementById('chatMessages');
    const examplesDiv = document.createElement('div');
    examplesDiv.className = 'text-center mt-4';
    examplesDiv.innerHTML = `
        <div class="text-sm text-gray-600 mb-2">أمثلة على الأسئلة:</div>
        <div class="flex flex-wrap justify-center gap-2">
            ${exampleQueries.map(query => 
                `<button class="example-query px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors" 
                         onclick="document.getElementById('messageInput').value='${query}'">${query}</button>`
            ).join('')}
        </div>
    `;
    chatMessages.appendChild(examplesDiv);
}
