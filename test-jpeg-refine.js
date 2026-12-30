import { GoogleGenAI } from "@google/genai";
import fs from 'fs';

const jpegBase64 = "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

async function test() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: jpegBase64,
            mimeType: 'image/png', // Intentionally mismatched
          }
        },
        { text: "make it blue" }
      ]
    },
    config: {
      imageConfig: { imageSize: "1K" }
    }
  });
  const part = response.candidates[0].content.parts[0];
  console.log("MimeType returned:", part.inlineData?.mimeType);
  console.log("Data length:", part.inlineData?.data?.length);
}
test().catch(console.error);
