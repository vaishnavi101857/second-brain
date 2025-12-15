import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MemoryItem } from '../../types';
// Changed import to openaiService
import { generateAnswerStream } from '../../services/openaiService';
import { Send, User, Bot, Loader2, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ChatInterfaceProps {
  memories: MemoryItem[];
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ memories }) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm your Second Brain powered by OpenAI. I have access to all the documents and notes you've shared. What would you like to know?",
      timestamp: Date.now()
    }
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setHistory(prev => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    const modelMsgId = (Date.now() + 1).toString();
    // Optimistic update for model message
    setHistory(prev => [...prev, {
      id: modelMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now(),
      isStreaming: true
    }]);

    try {
      const stream = generateAnswerStream(userMsg.text, memories, history);
      
      let fullText = '';
      for await (const chunk of stream) {
        fullText += chunk;
        setHistory(prev => prev.map(msg => 
          msg.id === modelMsgId ? { ...msg, text: fullText } : msg
        ));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsStreaming(false);
      setHistory(prev => prev.map(msg => 
        msg.id === modelMsgId ? { ...msg, isStreaming: false } : msg
      ));
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        {history.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex gap-4 max-w-4xl mx-auto ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-600'
            }`}>
              {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
            </div>
            
            <div className={`flex flex-col max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`px-5 py-3.5 rounded-2xl shadow-sm prose prose-sm max-w-none ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
              }`}>
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <ReactMarkdown 
                    components={{
                      ul: ({node, ...props}) => <ul className="list-disc pl-4 my-2" {...props} />,
                      ol: ({node, ...props}) => <ol className="list-decimal pl-4 my-2" {...props} />,
                      a: ({node, ...props}) => <a className="text-blue-500 underline" {...props} />
                    }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                )}
                {msg.isStreaming && (
                  <span className="inline-block w-2 h-4 ml-1 align-middle bg-indigo-400 animate-pulse"></span>
                )}
              </div>
              <span className="text-xs text-slate-400 mt-1 px-1">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative">
          <div className="absolute -top-12 left-0 right-0 flex justify-center pointer-events-none">
            {memories.length > 0 && history.length === 1 && (
               <div className="bg-indigo-50 text-indigo-700 text-xs py-1 px-3 rounded-full border border-indigo-100 flex items-center gap-1.5 animate-bounce">
                  <Sparkles size={12} />
                  Connected to {memories.length} memory sources
               </div>
            )}
          </div>
          
          <div className="relative flex items-center shadow-sm rounded-xl border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-500 transition-all overflow-hidden">
             <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={memories.length === 0 ? "Add memories to start chatting..." : "Ask your second brain..."}
              className="w-full px-4 py-3.5 outline-none text-slate-700 placeholder:text-slate-400"
              disabled={isStreaming}
            />
            <button
              type="submit"
              disabled={!input.trim() || isStreaming}
              className="p-2 mr-2 rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
            >
              {isStreaming ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
          <p className="text-center text-xs text-slate-400 mt-2">
            AI can make mistakes. Verify important information.
          </p>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;