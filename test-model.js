import { GoogleGenAI } from "@google/genai";
async function test() {
  const ai = new GoogleGenAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [
        { text: "A small red ball" }
      ]
    },
    config: {
      imageConfig: { imageSize: "1K" }
    }
  });
  const part = response.candidates[0].content.parts[0];
  console.log("MimeType returned:", part.inlineData?.mimeType);
}
test().catch(console.error);
