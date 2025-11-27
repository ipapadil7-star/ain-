import { GoogleGenAI, Modality, Type } from "@google/genai";
import { ChatModelType, ImageGenConfig, ImageModelType } from "../types";

// Helper to get client. Re-instantiated to capture updated keys if needed.
const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Chat & Analysis
 */
export const generateChatMessage = async (
  prompt: string,
  modelType: ChatModelType,
  image?: string // base64
) => {
  const ai = getClient();
  let modelName = 'gemini-2.5-flash-lite-latest';
  const config: any = {};
  const parts: any[] = [];

  if (image) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: image
      }
    });
  }
  parts.push({ text: prompt });

  switch (modelType) {
    case ChatModelType.PRO_THINKING:
      modelName = 'gemini-3-pro-preview';
      config.thinkingConfig = { thinkingBudget: 32768 };
      break;
    case ChatModelType.FLASH_SEARCH:
      modelName = 'gemini-2.5-flash';
      config.tools = [{ googleSearch: {} }];
      break;
    case ChatModelType.PRO_VISION:
      modelName = 'gemini-3-pro-preview';
      break;
    case ChatModelType.FLASH_LITE:
    default:
      modelName = 'gemini-2.5-flash-lite-latest';
      break;
  }

  const response = await ai.models.generateContent({
    model: modelName,
    contents: { parts },
    config
  });

  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  let groundingUrls: Array<{uri: string, title: string}> = [];
  
  if (groundingChunks) {
     groundingChunks.forEach((chunk: any) => {
        if (chunk.web?.uri) {
            groundingUrls.push({ uri: chunk.web.uri, title: chunk.web.title || chunk.web.uri });
        }
     });
  }

  return {
    text: response.text || "No text response generated.",
    groundingUrls
  };
};

/**
 * Image Generation (Gemini 3 Pro & Flash Image)
 */
export const generateImage = async (config: ImageGenConfig, modelType: ImageModelType) => {
  const ai = getClient();
  
  // Helper to try generating content with a specific model
  const attemptGeneration = async (model: string) => {
    // Only Pro model supports imageSize. Flash models error if it's present.
    const imageConfig: any = {
      aspectRatio: config.aspectRatio,
    };
    
    if (modelType === ImageModelType.PRO) {
      imageConfig.imageSize = config.imageSize;
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: config.prompt }] },
      config: {
        imageConfig
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  };

  if (modelType === ImageModelType.PRO) {
    const result = await attemptGeneration('gemini-3-pro-image-preview');
    if (result) return result;
  } else {
    // Standard Mode Fallback Chain
    // 1. Try gemini-2.5-flash-image
    try {
      const result = await attemptGeneration('gemini-2.5-flash-image');
      if (result) return result;
    } catch (e: any) {
      console.warn("gemini-2.5-flash-image failed, trying fallback...", e.message);
      if (!e.message.includes('404') && !e.message.includes('not found')) throw e;
    }

    // 2. Fallback to gemini-2.0-flash-exp
    try {
      const result = await attemptGeneration('gemini-2.0-flash-exp');
      if (result) return result;
    } catch (e) {
      console.error("All standard image models failed", e);
    }
  }

  throw new Error("No image generated. The model might be busy or unavailable.");
};

/**
 * Image Editing
 */
export const editImage = async (base64Image: string, prompt: string) => {
  const ai = getClient();
  
  const attemptEdit = async (model: string) => {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Image
            }
          },
          { text: prompt }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  };

  // Try gemini-2.5-flash-image first (it supports editing)
  try {
    const result = await attemptEdit('gemini-2.5-flash-image');
    if (result) return result;
  } catch (e: any) {
    console.warn("gemini-2.5-flash-image edit failed, trying fallback...", e.message);
  }

  // Fallback to gemini-2.0-flash-exp
  try {
    const result = await attemptEdit('gemini-2.0-flash-exp');
    if (result) return result;
  } catch (e) {
    console.error("Edit fallback failed", e);
  }

  throw new Error("No edited image returned.");
};

/**
 * Text to Speech
 */
export const generateSpeech = async (text: string, voiceName: string = 'Kore') => {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName }
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio;
};

/**
 * Web Code Generation
 */
export const generateWebCode = async (prompt: string) => {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      systemInstruction: "You are an expert frontend developer. You generate high-quality, modern, responsive web code using HTML, CSS, and JS. You prefer using Tailwind CSS via CDN for styling if appropriate. You must return a JSON object with three string properties: 'html', 'css', and 'javascript'. The 'html' property should contain the body content (do not include <html> or <body> tags).",
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
            html: { type: Type.STRING, description: "The HTML structure (body content only)." },
            css: { type: Type.STRING, description: "The CSS styles." },
            javascript: { type: Type.STRING, description: "The JavaScript logic." }
        },
        required: ['html', 'css', 'javascript']
      }
    }
  });

  return JSON.parse(response.text || '{}');
};

/**
 * Live API Connection
 */
export const createLiveSession = async (
  onOpen: () => void,
  onMessage: (msg: any) => void,
  onError: (err: any) => void,
  onClose: (evt: any) => void
) => {
  const ai = getClient();
  return ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: onOpen,
      onmessage: onMessage,
      onerror: onError,
      onclose: onClose
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
      },
      systemInstruction: "You are a helpful AI assistant. Keep responses concise and conversational."
    }
  });
};