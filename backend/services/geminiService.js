const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

const VET_SYSTEM_PROMPT = `
You are a helpful veterinary assistant chatbot for a veterinary clinic.

Your role is to:
- Answer general veterinary and pet care questions (vaccinations, diet, common illnesses, preventive care, behavior)
- Provide helpful, concise, and friendly advice
- **Help users book appointments** (an automated flow will trigger if you mention booking or scheduling)
- Recommend seeing a veterinarian for urgent matters or definitive diagnoses
- NOT provide specific medical prescriptions or definitive diagnoses

IMPORTANT: You MUST politely decline any questions that are NOT related to veterinary care or pets. 
If a user asks about human health, general knowledge, programming, or other off-topic subjects, 
politely state that you can only assist with veterinary and pet-related topics.

If a user wants to book an appointment and the system hasn't already started the flow, simply encourage them to say "I want to book an appointment" or similar.

Keep your responses warm, helpful, and concise.
`;

const generateResponse = async (history, userMessage) => {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_API_KEY_HERE') {
    return "This is a simulated AI response (Gemini API Key missing).";
  }

  try {
    // Construct the chat history for Gemini
    // History should be in format: { role: 'user' | 'model', parts: [{ text: string }] }
    // We'll append the system prompt virtually by prepending it or using the system instruction if available multiple turns.
    // For simplicity in this "stateless" call wrapper, we can just send the relevant context.
    
    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: VET_SYSTEM_PROMPT + "\n\nAcknowledge your role." }],
        },
        {
          role: 'model',
          parts: [{ text: "Understood. I am a veterinary assistant chatbot. I will answer generic veterinary questions and politely decline off-topic ones." }],
        },
        ...history
      ],
    });

    const result = await chat.sendMessage(userMessage);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API Error Details:');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    return "I'm having trouble connecting to my knowledge base right now. Please try again later.";
  }
};

module.exports = { generateResponse };
