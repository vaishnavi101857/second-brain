import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { MemoryItem, ChatMessage } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const MODEL_FAST = 'gemini-2.5-flash';
const MODEL_REASONING = 'gemini-2.5-flash';
const MODEL_EMBEDDING = 'text-embedding-004';

// --- Helper: Vector Math ---

const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
  if (vecA.length !== vecB.length) return 0;
  const dotProduct = vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
};

// --- Ingestion Services ---

const generateEmbedding = async (text: string): Promise<number[]> => {
  try {
    if (!text || text.trim().length === 0) return [];
    
    const response = await ai.models.embedContent({
      model: MODEL_EMBEDDING,
      contents: text.slice(0, 9000), // Safety truncation for embedding model limit
    });
    // Validating the response structure based on the SDK
    if (response.embeddings?.[0]?.values) {
        return response.embeddings[0].values;
    }
    return [];
  } catch (error) {
    console.warn("Failed to generate embedding:", error);
    return [];
  }
};

/**
 * Extracts text from an audio file and generates embedding.
 */
export const processAudioIngestion = async (
  base64Audio: string,
  mimeType: string
): Promise<{ content: string; embedding: number[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FAST,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Audio,
            },
          },
          {
            text: "Please provide a verbatim transcription of this audio file. If there are distinct speakers, label them. After the transcription, provide a brief 2-sentence summary.",
          },
        ],
      },
    });
    
    const text = response.text || "Could not transcribe audio.";
    const embedding = await generateEmbedding(text);
    
    return { content: text, embedding };
  } catch (error) {
    console.error("Audio ingestion error:", error);
    throw new Error("Failed to process audio file.");
  }
};

/**
 * Extracts text from a document (PDF, Image) and generates embedding.
 */
export const processDocumentIngestion = async (
  base64Data: string,
  mimeType: string
): Promise<{ content: string; embedding: number[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FAST,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
          {
            text: "Extract all legible text from this document. Preserve the structure as much as possible using Markdown. Do not summarize yet, just extract.",
          },
        ],
      },
    });

    const text = response.text || "Could not extract text from document.";
    const embedding = await generateEmbedding(text);

    return { content: text, embedding };
  } catch (error) {
    console.error("Document ingestion error:", error);
    throw new Error("Failed to process document.");
  }
};

/**
 * Summarizes/Scrapes a URL and generates embedding.
 */
export const processWebIngestion = async (url: string): Promise<{ content: string; embedding: number[] }> => {
  try {
    // We use the search tool to "browse" the content
    // Improved prompt to ensure better grounding and data retrieval
    const response = await ai.models.generateContent({
      model: MODEL_FAST,
      contents: {
        parts: [{
            text: `You are an intelligent research agent.
            Task: Retrieve and summarize the content of the webpage at this URL: ${url}
            
            Instructions:
            1. Use the googleSearch tool to find the content of this URL.
            2. If the URL is a specific article, summarize its key points and details.
            3. If the URL is a homepage, describe what the website is about.
            4. Provide a comprehensive, detailed note about the content found.
            
            URL: ${url}`
        }]
      },
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    
    // Check for grounding chunks to see if it actually found it
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const hasGrounding = chunks && chunks.length > 0;

    let content = response.text || "";
    
    // Fallback: If text is empty but we have chunks, use chunks to construct content
    if (!content && hasGrounding) {
        content = "Search Results Summary:\n";
        // @ts-ignore - SDK typing for groundingChunks might vary slightly
        content += chunks.map(c => `- ${c.web?.title || 'Source'}: ${c.web?.uri || ''}`).join('\n');
    }

    if (!content) {
        content = `Could not retrieve detailed content for ${url}. It may not be indexed or accessible.`;
    } else if (hasGrounding) {
        content += `\n\n[Source verified via Google Search]`;
    }
    
    const embedding = await generateEmbedding(content);

    return { content, embedding };
  } catch (error) {
    console.error("Web ingestion error:", error);
    throw new Error("Failed to process web content. Please verify the URL.");
  }
};

// --- RAG / Chat Services ---

/**
 * Smart Retrieval Strategy:
 * 1. Generates embedding for the query.
 * 2. Calculates Cosine Similarity with all memories.
 * 3. Falls back to keyword matching if embeddings are missing.
 * 4. Reranks and returns top results.
 */
const retrieveRelevantContext = async (query: string, memories: MemoryItem[]): Promise<MemoryItem[]> => {
  if (memories.length === 0) return [];

  // 1. Generate Query Embedding
  const queryEmbedding = await generateEmbedding(query);
  const hasEmbedding = queryEmbedding.length > 0;

  const lowerQuery = query.toLowerCase();
  
  const scored = memories.map(mem => {
    let score = 0;

    // Vector Search (Primary)
    if (hasEmbedding && mem.embedding && mem.embedding.length > 0) {
       score = cosineSimilarity(queryEmbedding, mem.embedding);
       // Boost exact matches slightly on top of semantic score
       if (mem.title.toLowerCase().includes(lowerQuery)) score += 0.1;
    } else {
       // Keyword Search (Fallback)
       if (mem.title.toLowerCase().includes(lowerQuery)) score += 0.5;
       if (mem.tags.some(t => lowerQuery.includes(t.toLowerCase()))) score += 0.3;
       if (mem.content.toLowerCase().includes(lowerQuery)) score += 0.1;
    }
    
    return { mem, score };
  });

  // Sort by score desc
  scored.sort((a, b) => b.score - a.score);

  // Filter out low relevance items (threshold depends on method)
  // For vector search, 0.4 is usually a decent soft threshold, but we'll take top 5 regardless for robustness
  return scored.slice(0, 5).map(s => s.mem);
};

export const generateAnswerStream = async function* (
  query: string,
  memories: MemoryItem[],
  history: ChatMessage[]
) {
  // Retrieve context asynchronously
  const contextItems = await retrieveRelevantContext(query, memories);
  
  const contextString = contextItems.map(item => {
    return `---
SOURCE: ${item.title} (${item.type})
DATE: ${new Date(item.timestamp).toISOString().split('T')[0]}
CONTENT:
${item.content.slice(0, 2000)}... (truncated)
---`;
  }).join('\n');

  const systemInstruction = `You are a "Second Brain" AI assistant. 
Your goal is to answer the user's questions based primarily on the provided CONTEXT from their personal knowledge base.

CRITICAL INSTRUCTIONS:
1. READ the CONTEXT provided below carefully. It contains the user's documents (like Resumes, Notes, etc.).
2. If the answer is found in the context, cite the source title clearly.
3. If the user asks about themselves (e.g., "What is my experience?", "Who am I?"), LOOK at the context for resumes or bio notes.
4. If the answer is NOT in the context, explicitly state "I couldn't find that information in your knowledge base" before offering general knowledge.
5. Be concise, helpful, and synthesized.

Today's date is ${new Date().toLocaleDateString()}.

CONTEXT:
${contextString || "No relevant personal memories found."}`;

  // Convert chat history to Gemini format
  const recentHistory = history.slice(-6).map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }]
  }));

  try {
    const chat = ai.chats.create({
      model: MODEL_REASONING,
      history: recentHistory,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    const result = await chat.sendMessageStream({ message: query });

    for await (const chunk of result) {
      const text = chunk.text;
      if (text) yield text;
    }
  } catch (error) {
    console.error("Chat generation error:", error);
    yield "I encountered an error generating the response. Please check your API key and connection.";
  }
};