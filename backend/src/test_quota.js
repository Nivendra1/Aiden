const fetch = require('node-fetch');

async function testQuota() {
    console.log("Testing Backend 429 Error Handling...");
    
    // Note: To truly test retries, we'd need to mock the Gemini SDK in the backend
    // or use a proxy. For this manual check, we'll verify the error response format.
    
    try {
        const res = await fetch('http://localhost:3001/api/aiden/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: "politics" }) // This triggers restricted mode, not 429
        });
        const data = await res.json();
        console.log("Response for restricted topic:", data);
        
        if (data.mode === 'restricted') {
            console.log("✅ Restricted mode check passed.");
        } else {
            console.error("❌ Restricted mode check failed.");
        }
    } catch (e) {
        console.error("Test failed:", e);
    }
}

testQuota();
