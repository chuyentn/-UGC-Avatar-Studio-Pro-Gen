import { GoogleGenAI, Type } from "@google/genai";
import { UserSettings, StoryboardBoard, ContentFormula, EnhancedVoice, AspectRatio } from '../types';

export const urlToBase64 = async (url: string): Promise<string> => {
  if (url.startsWith('data:')) {
    return url.split(',')[1];
  }
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const fileToPart = (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve({
        inlineData: { data: base64Data, mimeType: file.type },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const enhanceVoiceDescription = async (userInput: string): Promise<EnhancedVoice> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Transform this voice description into a concise, technical keyword-based prompt for an AI video generator. 
    User Input: "${userInput}"
    Requirement: VERY SHORT, 5-10 words maximum. Focus on timbre, accent, and pitch.
    Output: JSON format { "id": "VOICE_ID_XXXX", "description": "keywords here" }`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          description: { type: Type.STRING }
        },
        required: ["id", "description"]
      }
    }
  });
  return JSON.parse(response.text);
};

export const generateOpenAIImage = async (prompt: string, apiKey: string, aspectRatio: AspectRatio): Promise<string> => {
  let size = "1024x1024";
  if (aspectRatio === AspectRatio.Portrait) size = "1024x1792";
  else if (aspectRatio === AspectRatio.Landscape) size = "1792x1024";

  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "dall-e-3",
      prompt: prompt,
      n: 1,
      size: size,
      response_format: "b64_json"
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || "Lỗi khi gọi OpenAI API");
  }

  const data = await response.json();
  return `data:image/png;base64,${data.data[0].b64_json}`;
};

export const generateAvatarImage = async (
  settings: UserSettings,
  referenceFiles: File[],
  productFiles: File[]
): Promise<string[]> => {
  if (settings.imageProvider === 'openai') {
    if (!settings.openAIApiKey) {
      throw new Error("Vui lòng nhập OpenAI API Key trong phần Cấu hình.");
    }
    
    const requests: Promise<string>[] = [];
    const countPerRef = settings.numberOfImages || 1;
    
    const basePrompt = `Hyper-realistic UGC photo taken with a smartphone. 
      Subject: ${settings.region}. Lighting: ${settings.lighting}. 
      Background: ${settings.background || 'Blurry everyday life'}.
      FRONTAL VIEW, direct eye contact. Preserve skin texture.`;

    const customDetails = settings.customPrompt ? `Details: ${settings.customPrompt}` : '';
    let promptWithProduct = basePrompt + ` Action: holding a product naturally towards camera. ${customDetails}`;
    let promptWithoutProduct = basePrompt + ` Pose: Natural, engaging, ready to talk. ${customDetails}`;
    
    const hasProduct = productFiles.length > 0;
    const promptToUse = hasProduct ? promptWithProduct : promptWithoutProduct;

    for (let i = 0; i < countPerRef; i++) {
        requests.push(generateOpenAIImage(promptToUse, settings.openAIApiKey, settings.aspectRatio));
    }
    return Promise.all(requests);
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const requests: Promise<string>[] = [];
  const countPerRef = settings.numberOfImages || 1;
  const batches = referenceFiles.length > 0 ? referenceFiles : [null];

  // Prepare product part if exists
  let productPart: { inlineData: { data: string; mimeType: string } } | null = null;
  if (productFiles.length > 0) {
    try {
      productPart = await fileToPart(productFiles[0]);
    } catch (e) {
      console.warn("Failed to process product image");
    }
  }

  for (const file of batches) {
    let personPart = null;
    if (file) {
      try {
        personPart = await fileToPart(file);
      } catch (error) { continue; }
    }

    // Common Prompt Parts
    const basePrompt = `Hyper-realistic UGC photo taken with a smartphone. 
      Subject: ${settings.region}. Lighting: ${settings.lighting}. 
      Background: ${settings.background || 'Blurry everyday life'}.
      FRONTAL VIEW, direct eye contact. Preserve skin texture.`;

    const customDetails = settings.customPrompt ? `Details: ${settings.customPrompt}` : '';

    // Logic: If product exists, generate `count` images WITH product + 1 image WITHOUT product.
    // If no product, generate `count` images WITHOUT product.

    for (let i = 0; i < countPerRef; i++) {
        let partsWithProduct = [];
        let partsWithoutProduct = [];
        if (personPart) {
            partsWithProduct.push(personPart);
            partsWithoutProduct.push(personPart);
        }
        
        let promptWithoutProduct = basePrompt + ` Pose: Natural, engaging, ready to talk. Hand down or gesturing naturally (NOT holding anything). ${customDetails}`;
        
        if (productPart) {
            partsWithProduct.push(productPart);
            let promptWithProduct = basePrompt + `
            ACTION: The person is HOLDING the product shown in the second reference image.
            HANDLING: Natural grip, fingers wrapped realistically around the product. Showing the product label to the camera like a reviewer.
            CONSTRAINT: The product must look IDENTICAL to the reference. NO floating objects. NO fingers clipping through the bottle/box. NO text overlay.
            The person looks happy/confident recommending this product. ${customDetails}`;

            requests.push(ai.models.generateContent({
                model: 'gemini-3-pro-image-preview',
                contents: { parts: [...partsWithProduct, { text: promptWithProduct }] },
                config: { imageConfig: { aspectRatio: settings.aspectRatio, imageSize: settings.resolution } },
            }).then(response => {
                 const parts = response.candidates?.[0]?.content?.parts;
                 if (parts) {
                    for (const part of parts) {
                        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
                    }
                }
                throw new Error("No image data");
            }));
        }

        requests.push(ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: { parts: [...partsWithoutProduct, { text: promptWithoutProduct }] },
            config: { imageConfig: { aspectRatio: settings.aspectRatio, imageSize: settings.resolution } },
        }).then(response => {
             const parts = response.candidates?.[0]?.content?.parts;
             if (parts) {
                for (const part of parts) {
                    if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
                }
            }
            throw new Error("No image data");
        }));
    }
  }
  return Promise.all(requests);
};

export const generateImageVariation = async (
  originalImageUrl: string,
  scriptContext: string,
  settings: UserSettings
): Promise<string> => {
  if (settings.imageProvider === 'openai') {
    if (!settings.openAIApiKey) {
      throw new Error("Vui lòng nhập OpenAI API Key trong phần Cấu hình.");
    }
    const prompt = `Hyper-realistic UGC photo, smartphone quality. Expression: intensely match "${scriptContext}". Sharp focus on mouth. Frontal view only.`;
    return generateOpenAIImage(prompt, settings.openAIApiKey, settings.aspectRatio);
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await urlToBase64(originalImageUrl);

  const prompt = `MAINTAIN 100% IDENTITY of charID_ugc_personal. Expression: intensely match "${scriptContext}". Sharp focus on mouth. Frontal view only. If holding a product, keep it stable and identical.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: 'image/png' } },
        { text: prompt }
      ]
    },
    config: { imageConfig: { aspectRatio: settings.aspectRatio, imageSize: settings.resolution } }
  });

  const parts = response.candidates?.[0]?.content?.parts;
  if (parts) {
    for (const part of parts) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to vary image");
};

export const constructVeoPrompt = (
  index: number, 
  total: number, 
  script: string, 
  voice: EnhancedVoice, 
  music: string,
  duration: number
): string => {
  const promptObj = {
    prompt: `${index}/${total}`,
    setting: {
      id: "settingID_ugc_studio_home",
      character: {
        name: "UGC Personal",
        id: "charID_ugc_personal",
        action: "talking head, natural micro-expressions, lipsyncing naturally. If holding product: keeping it steady.",
        visualElements: "natural indoor lighting, smartphone camera depth of field"
      }
    },
    camera: "Medium close-up, fixed smartphone position, stable focus on face",
    voice: {
      character: `Voice Character [${voice.id}]`,
      accent: voice.description,
      dialogue: script
    },
    tone: "Authentic, energetic, friendly",
    backgroundAudio: {
      musicStyle: music || "Natural ambient background noise",
      sfx: "No aggressive noises, clean audio focus"
    },
    negativePrompt: "blurry, low quality, cartoonish, watermark, inconsistent facial features, text overlays, warped face, floating limbs, melting hands, product clipping through hands",
    durationSeconds: duration.toString(),
    quality: "4K",
    voiceLanguage: "Speak Only Vietnamese",
    displayText: "Don't show captions, text overlays"
  };

  return JSON.stringify(promptObj, null, 2);
};

export const generateVeoVideo = async (
  imageUrl: string, 
  jsonPrompt: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await urlToBase64(imageUrl);

  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: jsonPrompt,
      image: {
        imageBytes: base64Data,
        mimeType: 'image/png',
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '9:16'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    if (operation.error) throw new Error(String((operation.error as any)?.message));

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const videoBlob = await response.blob();
    return URL.createObjectURL(videoBlob);
  } catch (error: any) {
    throw error;
  }
};

export const generateScriptWithFormula = async (topic: string, formula: ContentFormula, numScenes: number): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  // Updated prompt for longer, more natural scripts
  const prompt = `Write a high-converting UGC script about: "${topic}". Formula: ${formula}. 
  Split into exactly ${numScenes} scenes. 
  IMPORTANT: Each scene MUST be conversational and long enough to last 6-8 seconds (approx 20-30 words). 
  Use natural Vietnamese filler words, emotional hooks, and clear product benefits.
  Output JSON array of strings only.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
    }
  });
  return JSON.parse(response.text);
};

export const splitScriptStrictly = async (fullScript: string, numScenes: number): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  // Updated prompt to ensure segments are substantial
  const prompt = `Split this script into exactly ${numScenes} segments. 
  Each segment must be substantial (aim for 20-30 words) to ensure 6-8 seconds of video. 
  Keep text identical to source but group sentences logically.
  Script: "${fullScript}"
  Output JSON array of strings.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
    }
  });
  return JSON.parse(response.text);
};