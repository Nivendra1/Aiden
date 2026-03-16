const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const key = process.env.GEMINI_API_KEY;
console.log('Testing Key:', key ? key.substring(0, 8) + '...' : 'MISSING');

if (!key) {
    console.error('ERROR: GEMINI_API_KEY NOT FOUND IN .env');
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(key);

async function test() {
    try {
        console.log('--- Testing gemini-2.0-flash ---');
        const model2 = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const result2 = await model2.generateContent('Hello, say "Key 2.0 works"');
        console.log('Response:', result2.response.text());

        console.log('\n--- Testing gemini-1.5-flash ---');
        const model15 = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result15 = await model15.generateContent('Hello, say "Key 1.5 works"');
        console.log('Response:', result15.response.text());

    } catch (err) {
        console.error('\n--- TEST FAILED ---');
        console.error('Status Code:', err.status);
        console.error('Message:', err.message);
        if (err.message.includes('429') || err.message.includes('quota')) {
            console.error('\nCONCLUSION: The API Key itself is reaching quota limits.');
        } else {
            console.error('\nCONCLUSION: Unknown API error.');
        }
    }
}

test();
