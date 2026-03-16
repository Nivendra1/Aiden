const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function findWorkingModel() {
    const key = process.env.GEMINI_API_KEY;
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
    const models = [];
    try {
        const res = await fetch(listUrl);
        const data = await res.json();
        if (res.ok) {
            data.models.forEach(m => {
                if (m.supportedGenerationMethods.includes('generateContent')) {
                    models.push(m.name.replace('models/', ''));
                }
            });
        }
    } catch (e) {
        console.error("List failed:", e.message);
        return;
    }

    console.log(`Found ${models.length} candidate models. Testing each...`);

    for (const m of models) {
        process.stdout.write(`Testing ${m}... `);
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`;
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: "hi" }] }],
                    generationConfig: { maxOutputTokens: 5 }
                })
            });
            const data = await res.json();
            if (res.ok) {
                console.log("✅ SUCCESS");
                return m;
            } else {
                console.log(`❌ ${res.status}: ${data.error?.message.substring(0, 30)}...`);
            }
        } catch (e) {
            console.log(`❌ FAILED: ${e.message}`);
        }
    }
    return null;
}

findWorkingModel().then(working => {
    if (working) {
        console.log(`\n🎉 FINAL VERDICT: Use '${working}'`);
    } else {
        console.log("\n💀 FINAL VERDICT: All models are exhausted.");
    }
});
