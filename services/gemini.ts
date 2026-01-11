
import { GoogleGenAI, Type } from "@google/genai";
import { AllocationRecord } from "../types";

export const analyzeAllocations = async (data: AllocationRecord[], query: string) => {
  // Fix: Always use the named parameter `apiKey` and fetch it from process.env.API_KEY.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `
    Tu es un expert senior en gestion forestière et reboisement au Maroc. 
    Tu analyses les données d'affectation de plants (péréquation).
    Le contexte est le suivant :
    - DRAENF : Direction Régionale
    - DPANEF : Direction Provinciale
    - SSP : Station de Semences et de Plants (Pépinière)
    - Marchés de plantation : les contrats de travaux.
    - Marchés de fourniture : les contrats d'achat de plants.
    
    Réponds de manière concise, technique et utile. Si l'utilisateur demande des statistiques, calcule-les à partir des données fournies.
    Données actuelles : ${JSON.stringify(data)}
  `;

  try {
    // Fix: Using gemini-3-pro-preview for complex reasoning and data analysis tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: query,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    // Fix: Access the generated text using the .text property (not a method).
    return response.text;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Une erreur est survenue lors de l'analyse IA.";
  }
};
