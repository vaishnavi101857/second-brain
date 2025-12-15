export enum MemoryType {
  TEXT = 'TEXT',
  DOCUMENT = 'DOCUMENT',
  AUDIO = 'AUDIO',
  WEB = 'WEB'
}

export interface MemoryItem {
  id: string;
  type: MemoryType;
  title: string;
  content: string; // The extracted text or raw content
  originalSource?: string; // URL or filename
  timestamp: number;
  summary?: string;
  tags: string[];
  embedding?: number[]; // Vector embedding for semantic search
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
  isStreaming?: boolean;
  relatedMemoryIds?: string[]; // IDs of memories used for this answer
}

export interface IngestionStatus {
  isProcessing: boolean;
  progress?: string;
  error?: string;
}

export type ViewMode = 'chat' | 'knowledge' | 'system';