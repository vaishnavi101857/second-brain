import OpenAI from "openai";
import { MemoryItem, ChatMessage } from "../types";

// Safe API key access that works in both polyfilled and raw environments
// @ts-ignore
const apiKey = (typeof process !== 'undefined' && process.env?.API_KEY) ? process.env.API_KEY : '';

const openai = new OpenAI({ 
  apiKey: apiKey,
  dangerouslyAllowBrowser: true 
});

const MODEL_CHAT = 'gpt-4o';
const MODEL_EMBEDDING = 'text-embedding-3-small';
const MODEL_AUDIO = 'whisper-1';

// --- Helper: Vector Math ---

const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
  if (vecA.length !== vecB.length) return 0;
  const dotProduct = vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
};

// --- Helper: Base64 to File/Blob ---
const base64ToBlob = (base64: string, mimeType: string): Blob => {
  const byteCharacters = atob(base64);
  const byteArrays = [];
  
  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512);
    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    byteArrays.push(byteArray);
  }
  
  return new Blob(byteArrays, { type: mimeType });
};

// --- Ingestion Services ---

const generateEmbedding = async (text: string): Promise<number[]> => {
  try {
    if (!text || text.trim().length === 0) return [];
    
    const response = await openai.embeddings.create({
      model: MODEL_EMBEDDING,
      input: text.slice(0, 8000), // Truncate to safe limit
    });
    
    return response.data[0].embedding;
  } catch (error) {
    console.warn("Failed to generate embedding:", error);
    return [];
  }
};

/**
 * Extracts text from an audio file using Whisper.
 */
export const processAudioIngestion = async (
  base64Audio: string,
  mimeType: string
): Promise<{ content: string; embedding: number[] }> => {
  try {
    const audioBlob = base64ToBlob(base64Audio, mimeType);
    const audioFile = new File([audioBlob], "input.audio", { type: mimeType });

    const response = await openai.audio.transcriptions.create({
      file: audioFile,
      model: MODEL_AUDIO,
      prompt: "Transcribe this audio verbatim. If there are speakers, identify them.",
    });
    
    const text = response.text || "Could not transcribe audio.";
    const embedding = await generateEmbedding(text);
    
    return { content: text, embedding };
  } catch (error) {
    console.error("Audio ingestion error:", error);
    throw new Error("Failed to process audio file: " + (error instanceof Error ? error.message : String(error)));
  }
};

/**
 * Extracts text from a document (Image) using GPT-4o Vision.
 */
export const processDocumentIngestion = async (
  base64Data: string,
  mimeType: string
): Promise<{ content: string; embedding: number[] }> => {
  try {
    // Check if it's an image
    if (mimeType.startsWith('image/')) {
        const response = await openai.chat.completions.create({
            model: MODEL_CHAT,
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: "Extract all legible text from this image. Preserve the structure as much as possible using Markdown." },
                        { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Data}` } }
                    ]
                }
            ],
            max_tokens: 4096,
        });
        const text = response.choices[0]?.message?.content || "Could not extract text.";
        const embedding = await generateEmbedding(text);
        return { content: text, embedding };
    } else if (mimeType === 'application/pdf') {
        // Fallback for PDF
        return { 
            content: "[System: PDF content extraction requires a backend service in this OpenAI implementation. Please upload an image of the document or copy the text directly.]", 
            embedding: [] 
        };
    }

    return { content: "Unsupported file type for this demo.", embedding: [] };
  } catch (error) {
    console.error("Document ingestion error:", error);
    throw new Error("Failed to process document: " + (error instanceof Error ? error.message : String(error)));
  }
};

/**
 * Summarizes a URL using GPT-4o.
 */
export const processWebIngestion = async (url: string): Promise<{ content: string; embedding: number[] }> => {
  try {
    const response = await openai.chat.completions.create({
      model: MODEL_CHAT,
      messages: [
        {
            role: "system",
            content: "You are a helpful research assistant."
        },
        {
            role: "user",
            content: `Please analyze and summarize the content of the following URL based on your knowledge: ${url}. 
            If you cannot browse the live web, please state what this website is generally known for and what kind of content is usually found there, structured as a note.`
        }
      ]
    });

    const content = response.choices[0]?.message?.content || "Could not process URL.";
    const embedding = await generateEmbedding(content);

    return { content, embedding };
  } catch (error) {
    console.error("Web ingestion error:", error);
    throw new Error("Failed to process web content: " + (error instanceof Error ? error.message : String(error)));
  }
};

// --- RAG / Chat Services ---

const retrieveRelevantContext = async (query: string, memories: MemoryItem[]): Promise<MemoryItem[]> => {
  if (memories.length === 0) return [];

  // 1. Generate Query Embedding
  const queryEmbedding = await generateEmbedding(query);
  const hasEmbedding = queryEmbedding.length > 0;

  const lowerQuery = query.toLowerCase();
  
  const scored = memories.map(mem => {
    let score = 0;

    // Vector Search
    if (hasEmbedding && mem.embedding && mem.embedding.length > 0) {
       score = cosineSimilarity(queryEmbedding, mem.embedding);
       if (mem.title.toLowerCase().includes(lowerQuery)) score += 0.1;
    } else {
       // Keyword Fallback
       if (mem.title.toLowerCase().includes(lowerQuery)) score += 0.5;
       if (mem.tags.some(t => lowerQuery.includes(t.toLowerCase()))) score += 0.3;
       if (mem.content.toLowerCase().includes(lowerQuery)) score += 0.1;
    }
    
    return { mem, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5).map(s => s.mem);
};

export const generateAnswerStream = async function* (
  query: string,
  memories: MemoryItem[],
  history: ChatMessage[]
) {
  const contextItems = await retrieveRelevantContext(query, memories);
  
  const contextString = contextItems.map(item => {
    return `---
SOURCE: ${item.title} (${item.type})
DATE: ${new Date(item.timestamp).toISOString().split('T')[0]}
CONTENT:
${item.content.slice(0, 2000)}... (truncated)
---`;
  }).join('\n');

  const systemInstruction = `You are a "Second Brain" AI assistant powered by OpenAI. 
Your goal is to answer the user's questions based primarily on the provided CONTEXT from their personal knowledge base.

CRITICAL INSTRUCTIONS:
1. READ the CONTEXT provided below carefully.
2. If the answer is found in the context, cite the source title clearly.
3. If the user asks about themselves, look at the context for resumes or bio notes.
4. If the answer is NOT in the context, explicitly state "I couldn't find that in your knowledge base" before using general knowledge.

CONTEXT:
${contextString || "No relevant personal memories found."}`;

  // Map history to strict OpenAI roles
  const mappedHistory = history.slice(-6).map(msg => {
    let role: 'user' | 'assistant' | 'system' = 'user';
    if (msg.role === 'model') role = 'assistant';
    else if (msg.role === 'system') role = 'system';
    
    return {
        role: role,
        content: msg.text
    };
  });

  const messages = [
      { role: "system" as const, content: systemInstruction },
      ...mappedHistory,
      { role: "user" as const, content: query }
  ];

  try {
    const stream = await openai.chat.completions.create({
      model: MODEL_CHAT,
      messages: messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) yield content;
    }
  } catch (error) {
    console.error("Chat generation error:", error);
    const errorMsg = error instanceof Error ? error.message : String(error);
    yield `**OpenAI API Error**: ${errorMsg}. \n\nPlease check your API key and network connection.`;
  }
};