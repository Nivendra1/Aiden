const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function listModels() {
    const key = process.env.GEMINI_API_KEY;
    console.log("Using API Key:", key ? key.substring(0, 5) + "..." : "NONE");
    
    // Test both v1 and v1beta
    const versions = ['v1', 'v1beta'];
    
    for (const v of versions) {
        console.log(`\n--- Listing models for ${v} ---`);
        const url = `https://generativelanguage.googleapis.com/${v}/models?key=${key}`;
        try {
            const res = await fetch(url);
            const data = await res.json();
            if (res.ok) {
                if (data.models && data.models.length > 0) {
                    data.models.forEach(m => {
                        console.log(`- ${m.name} (${m.supportedGenerationMethods.join(', ')})`);
                    });
                } else {
                    console.log("No models found.");
                }
            } else {
                console.log(`❌ Error ${res.status}: ${data.error?.message}`);
            }
        } catch (e) {
            console.log(`❌ Request failed: ${e.message}`);
        }
    }
}

listModels();
