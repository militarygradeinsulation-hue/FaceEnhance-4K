import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const resolveGeminiAspectRatio = (aspectRatio: string, width?: number, height?: number): string => {
  if (aspectRatio === 'custom' && width && height) {
    if (width === height) return '1:1';
    if (width > height) {
      const ratio = width / height;
      if (ratio > 2) return '21:9';
      if (ratio > 1.5) return '16:9';
      if (ratio > 1.25) return '4:3';
      return '1:1';
    } else {
      const ratio = height / width;
      if (ratio > 1.5) return '9:16';
      if (ratio > 1.25) return '3:4';
      return '1:1';
    }
  }
  return aspectRatio === 'custom' ? '1:1' : aspectRatio;
};

const MAX_RETRIES = 2;
const INITIAL_RETRY_DELAY = 1000;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for large base64 images
  app.use(express.json({ limit: '50mb' }));

  // API Route: Enhance Face with Auto-Healing & 4K Fallback
  app.post("/api/enhance", async (req, res) => {
    try {
      const { cropData, config } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const modelPrompt = config.prompt 
        ? `AETHERIS FORENSIC RECONSTRUCTION: Enhance the image, focusing on forensic details: "${config.prompt}". Increase the resolution to ${config.resolution} precision quality, removing all pixelation, motion blur, and artifacts. Reconstruct sharp facial features, anatomical accuracy, skin pore depth, and realistic lighting while strictly preserving identity. The final output must be an ultra-clean forensic photographic document.`
        : `AETHERIS FORENSIC RECONSTRUCTION: Perform deep facial reconstruction. Increase resolution to ${config.resolution} precision quality, removing all blurriness, sensor noise, and artifacts. Make the facial features sharp, photorealistic, and highly detailed with natural skin textures, specular eye highlights, and authentic identity. Output a professional-grade photograph.`;
      
      const safeAspectRatio = resolveGeminiAspectRatio(config.aspectRatio, cropData.rect.width, cropData.rect.height);
      const rawBase64 = cropData.base64.includes(',') ? cropData.base64.split(',')[1] : cropData.base64;
      const mimeType = cropData.base64.startsWith('data:') ? cropData.base64.split(';')[0].split(':')[1] : 'image/png';

      let base64Result = null;
      let failureReason = null;
      let usedModel = 'gemini-3.1-flash-image';
      let usedResolution = config.resolution;

      // Attempt 1: Gemini 3.1 Flash Image with requested resolution
      try {
        const response = await ai.models.generateContent({
          model: usedModel,
          contents: {
            parts: [
              { inlineData: { data: rawBase64, mimeType } },
              { text: modelPrompt },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio: safeAspectRatio as any,
              imageSize: usedResolution
            }
          },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            base64Result = `data:${part.inlineData.mimeType || "image/jpeg"};base64,${part.inlineData.data}`;
            break;
          }
          if (part.text) {
            failureReason = part.text;
          }
        }
      } catch (err: any) {
        console.warn("Primary image generation error:", err.message);
        failureReason = err.message;
      }

      // Attempt 2: Fallback to Gemini 3.1 Flash Lite Image
      if (!base64Result) {
        console.log("Switching to fallback model: gemini-3.1-flash-lite-image with 2K resolution");
        usedModel = 'gemini-3.1-flash-lite-image';
        usedResolution = config.resolution === '4K' ? '2K' : config.resolution;

        try {
          const fallbackResponse = await ai.models.generateContent({
            model: usedModel,
            contents: {
              parts: [
                { inlineData: { data: rawBase64, mimeType } },
                { text: modelPrompt + " (High priority fallback restoration)" },
              ],
            },
            config: {
              imageConfig: {
                aspectRatio: safeAspectRatio as any,
                imageSize: usedResolution
              }
            },
          });

          for (const part of fallbackResponse.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
              base64Result = `data:${part.inlineData.mimeType || "image/jpeg"};base64,${part.inlineData.data}`;
              break;
            }
            if (part.text && !failureReason) {
              failureReason = part.text;
            }
          }
        } catch (fbErr: any) {
          console.warn("Fallback image generation error:", fbErr.message);
        }
      }

      if (!base64Result) {
        throw new Error(failureReason || "Google AI Screen Watcher detected generation failure: Model did not return valid image bytes.");
      }
      
      res.json({ resultUrl: base64Result, meta: { model: usedModel, resolution: usedResolution } });
    } catch (error: any) {
      console.error("Enhancement failed completely:", error);
      res.status(500).json({ error: error.message || "An unexpected error occurred during image enhancement." });
    }
  });

  // API Route: Refine Face
  app.post("/api/refine", async (req, res) => {
    try {
      const { imageBase64OrUrl, editInstruction, config } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const rawBase64 = imageBase64OrUrl.includes(',') 
        ? imageBase64OrUrl.split(',')[1] 
        : imageBase64OrUrl;
      const mimeType = imageBase64OrUrl.startsWith('data:') ? imageBase64OrUrl.split(';')[0].split(':')[1] : 'image/png';

      const modelPrompt = `AETHERIS REFINEMENT PROTOCOL: Refine and modify this photograph according to these exact instructions: "${editInstruction}". Maintain forensic ${config.resolution} high-resolution clarity, natural texture, lighting consistency, and anatomical accuracy. Return the edited photograph.`;
      const safeAspectRatio = resolveGeminiAspectRatio(config.aspectRatio);

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: rawBase64,
                mimeType: mimeType,
              },
            },
            {
              text: modelPrompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: safeAspectRatio as any,
            imageSize: config.resolution,
          },
        },
      });

      let base64Result = null;
      let textMsg = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          base64Result = `data:${part.inlineData.mimeType || "image/jpeg"};base64,${part.inlineData.data}`;
          break;
        }
        if (part.text) {
          textMsg = part.text;
        }
      }

      if (!base64Result) {
        throw new Error(textMsg || "No image data returned from Gemini API");
      }
      
      res.json({ resultUrl: base64Result });
    } catch (error: any) {
      console.error("Refinement failed:", error);
      res.status(500).json({ error: error.message || "Failed to apply refinement." });
    }
  });

  // API Route: Synthesize Multiple Images
  app.post("/api/synthesize", async (req, res) => {
    try {
      const { images, synthesisPrompt, config } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const imageParts: any[] = images.map((img: any) => ({
        inlineData: {
          data: img.base64.includes(',') ? img.base64.split(',')[1] : img.base64,
          mimeType: img.mimeType || 'image/png',
        }
      }));

      const fullPrompt = `AETHERIS MULTI-IMAGE FORENSIC SYNTHESIS PROTOCOL:\n` +
        `You are provided with ${images.length} source reference images.\n` +
        `SYNTHESIS DIRECTIVE: "${synthesisPrompt}".\n\n` +
        `EXECUTION REQUIREMENTS:\n` +
        `1. Seamlessly combine and composite the subjects, faces, elements, lighting, and environmental styles from the ${images.length} source photos into a single unified photograph.\n` +
        `2. Ensure consistent perspective, matched directional lighting, realistic ambient reflections, and seamless anatomical integration.\n` +
        `3. Output resolution must be ${config.resolution} with sharp focus and zero compositing seams or visual artifacts.\n` +
        `4. Return ONLY the synthesized final photograph.`;

      const safeAspectRatio = resolveGeminiAspectRatio(config.aspectRatio);

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image',
        contents: {
          parts: [
            ...imageParts,
            { text: fullPrompt },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: safeAspectRatio as any,
            imageSize: config.resolution,
          },
        },
      });

      let base64Result = null;
      let textMsg = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          base64Result = `data:${part.inlineData.mimeType || "image/jpeg"};base64,${part.inlineData.data}`;
          break;
        }
        if (part.text) {
          textMsg = part.text;
        }
      }

      if (!base64Result) {
        throw new Error(textMsg || "No image data returned from Gemini API");
      }
      
      res.json({ resultUrl: base64Result });
    } catch (error: any) {
      console.error("Multi-image synthesis failed:", error);
      res.status(500).json({ error: error.message || "Multi-image synthesis failed." });
    }
  });

  // API Route: Create & Edit Images with gemini-3.1-flash-image-preview
  app.post("/api/create-image", async (req, res) => {
    try {
      const { prompt, imageBase64, aspectRatio = "1:1", resolution = "1K" } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      const parts: any[] = [];
      if (imageBase64) {
        const rawBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const mimeType = imageBase64.startsWith('data:') ? imageBase64.split(';')[0].split(':')[1] : 'image/png';
        parts.push({
          inlineData: { data: rawBase64, mimeType }
        });
      }
      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: resolveGeminiAspectRatio(aspectRatio) as any,
            imageSize: resolution,
          },
        },
      });

      let base64Result = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          base64Result = `data:${part.inlineData.mimeType || "image/jpeg"};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!base64Result) {
        throw new Error("No image data returned from Flash Image model");
      }

      res.json({ resultUrl: base64Result });
    } catch (error: any) {
      console.error("Create image failed:", error);
      res.status(500).json({ error: error.message || "Failed to create or edit image." });
    }
  });

  // API Route: Grounded Search with gemini-3.5-flash + Google Search
  app.post("/api/search", async (req, res) => {
    try {
      const { query } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: query,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text || "No information found.";
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const sources = groundingMetadata?.groundingChunks?.map((chunk: any) => ({
        title: chunk.web?.title || 'Web Source',
        url: chunk.web?.uri || '#'
      })) || [];

      res.json({ text, sources });
    } catch (error: any) {
      console.error("Search failed:", error);
      res.status(500).json({ error: error.message || "Search failed." });
    }
  });

  // API Route: Generate Video with veo-3.1-fast-generate-preview
  app.post("/api/generate-video", async (req, res) => {
    try {
      const { prompt, imageBase64, aspectRatio = "16:9" } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      const veoConfig: any = {
        aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
        durationSeconds: 5,
      };

      if (imageBase64) {
        const rawBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const mimeType = imageBase64.startsWith('data:') ? imageBase64.split(';')[0].split(':')[1] : 'image/png';
        veoConfig.image = {
          imageBytes: rawBase64,
          mimeType: mimeType,
        };
      }

      const operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt || 'Cinematic high quality video animation',
        config: veoConfig,
      });

      // Wait for operation completion
      let operationResult = operation;
      while (!operationResult.done) {
        await sleep(3000);
        operationResult = await ai.operations.getVideosOperation({ operation: operationResult });
      }

      const videoUri = operationResult.response?.generatedVideos?.[0]?.video?.uri;
      if (!videoUri) {
        throw new Error("No video URI returned from Veo generation");
      }

      res.json({ videoUrl: videoUri });
    } catch (error: any) {
      console.error("Video generation failed:", error);
      res.status(500).json({ error: error.message || "Video generation failed." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
