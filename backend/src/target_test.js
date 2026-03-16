const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function testTargetModel() {
    const key = process.env.GEMINI_API_KEY;
    const model = 'gemini-2.5-flash';
    const version = 'v1beta';
    
    console.log(`Testing ${model} (${version}) with current key...`);
    const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${key}`;
    
    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hello, confirm you are working." }] }]
            })
        });
        const data = await res.json();
        if (res.ok) {
            console.log(`✅ ${model}: SUCCESS`);
            console.log("Response snippet:", data.candidates[0].content.parts[0].text.substring(0, 50));
        } else {
            console.log(`❌ ${model}: ${res.status} - ${data.error?.message}`);
        }
    } catch (e) {
        console.log(`❌ Request failed: ${e.message}`);
    }
}

testTargetModel();
