const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function check() {
    console.log("Checking API Key availability...");
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        console.error("❌ No API key found.");
        return;
    }

    const models = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];
    const versions = ['v1beta', 'v1'];

    for (const m of models) {
        for (const v of versions) {
            console.log(`\n--- Testing ${m} (${v}) ---`);
            const url = `https://generativelanguage.googleapis.com/${v}/models/${m}:generateContent?key=${key}`;
            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: "hi" }] }]
                    })
                });
                const data = await res.json();
                if (res.ok) {
                    console.log(`✅ ${m} (${v}): SUCCESS`);
                } else {
                    console.log(`❌ ${m} (${v}): ${res.status} - ${data.error?.message}`);
                }
            } catch (e) {
                console.log(`❌ ${m} (${v}): Error - ${e.message}`);
            }
        }
    }
}

check();
