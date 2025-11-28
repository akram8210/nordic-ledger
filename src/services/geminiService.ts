import { GoogleGenAI } from "@google/genai";
import type { AppState } from "../types";


// This is a dummy key check. In production, this would be handled securely.
// We assume process.env.API_KEY is available or user provides it.
// For this demo, we will gracefully handle missing keys.

export const askAccountant = async (
  prompt: string, 
  contextData: Partial<AppState>, 
  apiKey: string
): Promise<string> => {
  if (!apiKey) {
    return "API Key is missing. Please configure it in the code or environment.";
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // Construct a context-aware prompt
    const systemInstruction = `
      You are an expert Swedish accountant assistant for a program called 'NordicLedger'. 
      You help the user understand their finances.
      
      Current Financial Context:
      - Total Invoices: ${contextData.invoices?.length || 0}
      - Total Inventory Items: ${contextData.inventory?.length || 0}
      - Company Name: ${contextData.company?.name || 'Unknown'}
      
      Rules:
      1. Answer specifically about Swedish accounting laws (Bokföringslag) if asked.
      2. Keep answers concise and professional.
      3. If asked about data, refer to the context provided above.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return response.text || "I could not generate a response.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Sorry, I encountered an error communicating with the AI service.";
  }
};