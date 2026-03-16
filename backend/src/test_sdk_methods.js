const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

console.log('genAI keys:', Object.keys(genAI));
console.log('genAI prototype keys:', Object.keys(Object.getPrototypeOf(genAI)));

async function run() {
  try {
    // In some versions it might be separate or different
    // Let's try to list models if it exists
    if (genAI.listModels) {
        const models = await genAI.listModels();
        console.log('Available Models via genAI.listModels():');
        console.log(models);
    } else {
        console.log('genAI.listModels is NOT available');
    }
  } catch (e) {
    console.error('Error during run:', e);
  }
}
run();
