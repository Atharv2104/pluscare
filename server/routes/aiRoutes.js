const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');

// Initialize Gemini safely
let ai = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is not set in .env. AI routes will return 503.');
}

// System prompt to guide the AI's behavior
const SYSTEM_INSTRUCTION = `
You are an expert medical triage assistant for the 'PlusCare' telemedicine platform.
Your goal is to quickly assess a user's symptoms and recommend the type of specialist they should book an appointment with.

Rules:
1. ALWAYS include a prominent disclaimer that you are an AI, not a doctor, and this is not medical advice.
2. If the user mentions severe symptoms (chest pain, difficulty breathing, severe bleeding), instruct them to CALL EMERGENCY SERVICES (911) IMMEDIATELY.
3. Keep your responses concise, empathetic, and formatted in easy-to-read bullet points.
4. Recommend ONE specific type of specialist on the PlusCare platform (e.g., General Physician, Cardiologist, Dermatologist, Neurologist, Pediatrician).
`;

// @route   POST /api/ai/chat
// @desc    Process user message and return AI triage recommendation
// @access  Public (or Private if you only want logged-in users to use it)
router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        message: 'AI Service is currently unavailable. (Missing API Key). Please try searching for a doctor manually.'
      });
    }

    // Call Gemini API
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2, // Keep it focused and less creative/hallucinatory
      }
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ message: 'Error communicating with AI service. Please try again later.' });
  }
});

module.exports = router;
