const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function listModelsDetailed() {
    const key = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (res.ok) {
            console.log("--- AVAILABLE MODELS ---");
            data.models.forEach(m => {
                const shortName = m.name.replace('models/', '');
                console.log(`MODEL: ${shortName}`);
            });
        } else {
            console.log("Error:", data.error?.message);
        }
    } catch (e) {
        console.log("Failed:", e.message);
    }
}

listModelsDetailed();
