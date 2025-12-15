import React from 'react';
import { Database, Server, Brain, Users, Cloud, Lock, FileText, ArrowRight } from 'lucide-react';

const ArchitectureView: React.FC = () => {
  return (
    <div className="flex-1 h-full bg-slate-50 overflow-y-auto p-8">
      <div className="max-w-5xl mx-auto space-y-12">
        
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900">System Architecture: Second Brain</h1>
          <p className="text-lg text-slate-600 mt-2 max-w-3xl">
            A technical overview of the multi-modal ingestion pipeline, RAG implementation, and privacy-focused design decisions.
          </p>
        </div>

        {/* High Level Diagram */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-800 mb-6">1. Data Flow & Pipeline</h2>
          
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between text-center relative">
            {/* Input Sources */}
            <div className="flex flex-col gap-4 w-full md:w-1/4">
              <div className="p-4 bg-orange-50 border border-orange-100 rounded-xl">
                 <div className="flex justify-center mb-2"><FileText className="text-orange-500" /></div>
                 <h3 className="font-semibold text-orange-900">Multi-Modal Input</h3>
                 <p className="text-xs text-orange-700 mt-1">PDF, MD, Audio, Web</p>
              </div>
            </div>

            <ArrowRight className="text-slate-300 rotate-90 md:rotate-0" size={32} />

            {/* Processing Layer */}
            <div className="flex flex-col gap-4 w-full md:w-1/4">
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl relative">
                 <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] px-2 py-0.5 rounded-full">Gemini 2.5 Flash</div>
                 <div className="flex justify-center mb-2"><Server className="text-indigo-500" /></div>
                 <h3 className="font-semibold text-indigo-900">Ingestion Pipeline</h3>
                 <p className="text-xs text-indigo-700 mt-1">Extraction, OCR, Transcription</p>
              </div>
            </div>

            <ArrowRight className="text-slate-300 rotate-90 md:rotate-0" size={32} />

            {/* Storage Layer */}
             <div className="flex flex-col gap-4 w-full md:w-1/4">
              <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
                 <div className="flex justify-center mb-2"><Database className="text-green-500" /></div>
                 <h3 className="font-semibold text-green-900">Vector Store</h3>
                 <p className="text-xs text-green-700 mt-1">Embeddings + Metadata + Time</p>
              </div>
            </div>

            <ArrowRight className="text-slate-300 rotate-90 md:rotate-0" size={32} />

            {/* Intelligence Layer */}
            <div className="flex flex-col gap-4 w-full md:w-1/4">
              <div className="p-4 bg-purple-50 border border-purple-100 rounded-xl relative">
                 <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-[10px] px-2 py-0.5 rounded-full">Gemini 2.5 Flash/Pro</div>
                 <div className="flex justify-center mb-2"><Brain className="text-purple-500" /></div>
                 <h3 className="font-semibold text-purple-900">RAG Synthesis</h3>
                 <p className="text-xs text-purple-700 mt-1">Context Injection + Reasoning</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Key Components Detail */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Database size={20} className="text-blue-500" />
                1.3 Data Indexing & Storage
             </h2>
             <ul className="space-y-4 text-sm text-slate-600">
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Chunking:</span>
                   <span>Recursive character splitting (500-1000 tokens) with overlap to preserve context boundaries.</span>
                </li>
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Metadata:</span>
                   <span>Stored alongside vectors: <code>source_id</code>, <code>timestamp</code>, <code>modality_type</code>. Enables temporal filtering.</span>
                </li>
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Storage:</span>
                   <span>Hybrid approach. <strong>PostgreSQL</strong> for document metadata/raw text (reliable, relational) + <strong>pgvector</strong> for embeddings (keeps architecture simple/unified).</span>
                </li>
             </ul>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Brain size={20} className="text-purple-500" />
                1.2 Retrieval Strategy (RAG)
             </h2>
             <ul className="space-y-4 text-sm text-slate-600">
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Hybrid Search:</span>
                   <span>Combine <strong>Semantic Search</strong> (Cosine Similarity) for conceptual matches with <strong>Keyword Search</strong> (BM25) for specific entities.</span>
                </li>
                 <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Ranking:</span>
                   <span>Re-rank retrieved chunks based on recency (Time Decay) and relevance score before sending to LLM context window.</span>
                </li>
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Synthesis:</span>
                   <span>Gemini 2.5 Flash generates final answer with citations linked to source documents.</span>
                </li>
             </ul>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Lock size={20} className="text-red-500" />
                1.5 Scalability & Privacy
             </h2>
             <ul className="space-y-4 text-sm text-slate-600">
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Privacy:</span>
                   <span><strong>Local-First Potential:</strong> Embeddings can be generated locally (e.g., Transformers.js). Raw data can be encrypted at rest. Cloud LLM only receives anonymized chunks in context.</span>
                </li>
                <li className="flex gap-3">
                   <span className="font-bold text-slate-900 whitespace-nowrap">Scaling:</span>
                   <span>Horizontal scaling of stateless ingestion workers. Database sharding by User ID ensures distinct failure domains and easy data locality compliance.</span>
                </li>
             </ul>
          </div>

           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Cloud size={20} className="text-sky-500" />
                Implementation Trade-offs
             </h2>
             <p className="text-sm text-slate-600 mb-3">
               For this specific React prototype, we simulated the backend to run entirely in the browser:
             </p>
             <ul className="space-y-2 text-sm text-slate-500 list-disc pl-4">
                <li><strong>Ingestion:</strong> Uses Gemini Multimodal input directly instead of Python backend parsers (LangChain/Unstructured).</li>
                <li><strong>Storage:</strong> Uses <code>localStorage</code> instead of PostgreSQL/Pinecone.</li>
                <li><strong>Retrieval:</strong> Uses in-memory array filtering instead of vector similarity search.</li>
             </ul>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ArchitectureView;