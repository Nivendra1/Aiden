async function test() {
    const res = await fetch('http://localhost:3001/api/aiden/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: "my water tank keeps overflowing", mode: "build" })
    });
    const data = await res.json();
    console.log("RESPONSE:", data.response);
    console.log("SPEC:", JSON.stringify(data.spec, null, 2));
}
test();
