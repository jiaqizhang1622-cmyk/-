
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY });

export async function extractOrderFromText(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract pre-order information from this text: "${text}". 
    Return details such as item name, shop name, payment date (in YYYY-MM-DD format), deposit amount, and final payment amount if present.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          itemName: { type: Type.STRING },
          shopName: { type: Type.STRING },
          paymentDate: { type: Type.STRING },
          depositAmount: { type: Type.NUMBER },
          finalAmount: { type: Type.NUMBER },
          platform: { type: Type.STRING }
        },
        required: ["itemName", "shopName", "paymentDate"]
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return null;
  }
}
