import React, { useState, useRef } from 'react';
import { MemoryType } from '../../types';
import { Upload, Link as LinkIcon, FileText, Mic, X, Loader2 } from 'lucide-react';
// Changed import to openaiService
import { processAudioIngestion, processDocumentIngestion, processWebIngestion } from '../../services/openaiService';

interface IngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMemory: (type: MemoryType, title: string, content: string, source?: string, embedding?: number[]) => void;
}

const IngestionModal: React.FC<IngestionModalProps> = ({ isOpen, onClose, onAddMemory }) => {
  const [activeTab, setActiveTab] = useState<MemoryType>(MemoryType.TEXT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [textInput, setTextInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setTextInput('');
    setTitleInput('');
    setUrlInput('');
    setError(null);
    setLoading(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1]; // Remove data url prefix
        
        let result;
        if (activeTab === MemoryType.AUDIO) {
          result = await processAudioIngestion(base64String, file.type);
        } else {
          result = await processDocumentIngestion(base64String, file.type);
        }

        onAddMemory(activeTab, file.name, result.content, file.name, result.embedding);
        resetForm();
        onClose();
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      setError("Failed to process file. Note: PDF ingestion requires an image or text format.");
      setLoading(false);
    }
  };

  const handleUrlSubmit = async () => {
    if (!urlInput) return;
    setLoading(true);
    setError(null);
    try {
      const result = await processWebIngestion(urlInput);
      onAddMemory(MemoryType.WEB, titleInput || urlInput, result.content, urlInput, result.embedding);
      resetForm();
      onClose();
    } catch (err) {
      setError("Failed to process URL.");
      setLoading(false);
    }
  };

  const handleTextSubmit = () => {
    if (!textInput || !titleInput) return;
    onAddMemory(MemoryType.TEXT, titleInput, textInput, "User Note");
    resetForm();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800">Add to Knowledge Base</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-full text-slate-500">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          {[
            { id: MemoryType.TEXT, icon: FileText, label: 'Note' },
            { id: MemoryType.DOCUMENT, icon: Upload, label: 'Document' },
            { id: MemoryType.AUDIO, icon: Mic, label: 'Audio' },
            { id: MemoryType.WEB, icon: LinkIcon, label: 'Web' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-b-2 border-indigo-600 text-indigo-600 bg-indigo-50/50'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-3">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
              <p className="text-sm font-medium">Processing with OpenAI...</p>
              <p className="text-xs text-slate-400">Transcribing audio or analyzing images</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeTab === MemoryType.TEXT && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      placeholder="e.g., Meeting Notes: Q4 Strategy"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Content</label>
                    <textarea
                      className="w-full border border-slate-300 rounded-lg p-2.5 h-32 focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                      placeholder="Type your note here..."
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={handleTextSubmit}
                    disabled={!titleInput || !textInput}
                    className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Save Note
                  </button>
                </>
              )}

              {activeTab === MemoryType.DOCUMENT && (
                <div className="text-center py-8 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                   <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".pdf,.md,.txt,.png,.jpg,.jpeg" 
                    onChange={handleFileChange}
                  />
                  <div className="bg-white p-3 rounded-full shadow-sm inline-block mb-3">
                     <Upload className="text-indigo-600" size={24} />
                  </div>
                  <h3 className="text-sm font-medium text-slate-900">Click to upload document</h3>
                  <p className="text-xs text-slate-500 mt-1">Supports Images & Text (PDF support limited)</p>
                </div>
              )}

              {activeTab === MemoryType.AUDIO && (
                <div className="text-center py-8 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                   <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="audio/*" 
                    onChange={handleFileChange}
                  />
                  <div className="bg-white p-3 rounded-full shadow-sm inline-block mb-3">
                     <Mic className="text-indigo-600" size={24} />
                  </div>
                  <h3 className="text-sm font-medium text-slate-900">Click to upload audio</h3>
                  <p className="text-xs text-slate-500 mt-1">Supports MP3, M4A, WAV (Whisper)</p>
                </div>
              )}

              {activeTab === MemoryType.WEB && (
                <>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title (Optional)</label>
                    <input
                      type="text"
                      className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      placeholder="Custom title"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">URL</label>
                    <input
                      type="url"
                      className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      placeholder="https://example.com/article"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                    />
                  </div>
                   <button
                    onClick={handleUrlSubmit}
                    disabled={!urlInput}
                    className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Process & Save
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IngestionModal;