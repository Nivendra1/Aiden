const { GoogleGenAI } = require('@google/genai');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

console.log('API KEY:', process.env.GEMINI_API_KEY ? 'Present' : 'Missing');

try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    console.log('ai instance created');
    console.log('ai.getGenerativeModel type:', typeof ai.getGenerativeModel);
    
    // Testing alternative constructor
    const ai2 = new GoogleGenAI(process.env.GEMINI_API_KEY);
    console.log('ai2 instance created (string constructor)');
    console.log('ai2.getGenerativeModel type:', typeof ai2.getGenerativeModel);
    
} catch (e) {
    console.error('Test failed:', e);
}
