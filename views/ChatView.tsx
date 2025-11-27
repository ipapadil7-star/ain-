import React, { useState, useRef, useEffect } from 'react';
import { Send, Upload, X, Search, Zap, Brain, Eye } from 'lucide-react';
import { ChatMessage, ChatModelType } from '../types';
import { generateChatMessage } from '../services/geminiService';

const ChatView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! I am your Gemini assistant. How can I help you today? I can analyze images, search the web, think deeply about complex problems, or just chat fast.' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ChatModelType>(ChatModelType.FLASH_LITE);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if ((!inputValue.trim() && !attachedImage) || isLoading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      text: inputValue,
      image: attachedImage || undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const result = await generateChatMessage(userMsg.text, selectedModel, userMsg.image);
      setMessages(prev => [...prev, {
        role: 'model',
        text: result.text,
        groundingUrls: result.groundingUrls
      }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error processing your request." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        // Strip prefix for API usage, keep for display
        const pureBase64 = base64.split(',')[1];
        setAttachedImage(pureBase64);
        // Auto-switch to Vision model if not already on a capable model
        if (selectedModel === ChatModelType.FLASH_LITE) {
            setSelectedModel(ChatModelType.PRO_VISION);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="h-16 border-b border-gray-800 flex items-center justify-between px-6 bg-gray-900/50 backdrop-blur">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          Chat Interface
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 font-normal">
            {selectedModel === ChatModelType.PRO_THINKING ? 'Thinking Mode (3 Pro)' : 
             selectedModel === ChatModelType.FLASH_SEARCH ? 'Search Grounding (Flash)' :
             selectedModel === ChatModelType.PRO_VISION ? 'Vision Analysis (3 Pro)' :
             'Fast Response (Flash Lite)'}
          </span>
        </h2>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-4 ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-gray-800 text-gray-200 rounded-bl-none border border-gray-700'
            }`}>
              {msg.image && (
                <img 
                  src={`data:image/jpeg;base64,${msg.image}`} 
                  alt="User upload" 
                  className="max-w-xs rounded-lg mb-3 border border-white/20"
                />
              )}
              <div className="whitespace-pre-wrap leading-relaxed text-sm">
                {msg.text}
              </div>
              
              {/* Grounding Sources */}
              {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-700/50">
                  <p className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Sources</p>
                  <div className="flex flex-wrap gap-2">
                    {msg.groundingUrls.map((source, i) => (
                      <a 
                        key={i} 
                        href={source.uri} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-xs bg-gray-900 hover:bg-black text-blue-400 px-2 py-1 rounded border border-gray-700 truncate max-w-[200px]"
                      >
                        {source.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-gray-800 rounded-2xl p-4 rounded-bl-none border border-gray-700 animate-pulse">
               <span className="text-gray-400 text-sm">Thinking...</span>
             </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-gray-900 border-t border-gray-800">
        <div className="flex gap-3 mb-3 overflow-x-auto pb-2">
           <button 
             onClick={() => setSelectedModel(ChatModelType.FLASH_LITE)}
             className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedModel === ChatModelType.FLASH_LITE ? 'bg-amber-500/10 border-amber-500 text-amber-500' : 'border-gray-700 text-gray-400 hover:border-gray-600'}`}
           >
             <Zap size={14} /> Fast
           </button>
           <button 
             onClick={() => setSelectedModel(ChatModelType.PRO_THINKING)}
             className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedModel === ChatModelType.PRO_THINKING ? 'bg-purple-500/10 border-purple-500 text-purple-500' : 'border-gray-700 text-gray-400 hover:border-gray-600'}`}
           >
             <Brain size={14} /> Deep Thinking
           </button>
           <button 
             onClick={() => setSelectedModel(ChatModelType.FLASH_SEARCH)}
             className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedModel === ChatModelType.FLASH_SEARCH ? 'bg-blue-500/10 border-blue-500 text-blue-500' : 'border-gray-700 text-gray-400 hover:border-gray-600'}`}
           >
             <Search size={14} /> Search
           </button>
           <button 
             onClick={() => setSelectedModel(ChatModelType.PRO_VISION)}
             className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedModel === ChatModelType.PRO_VISION ? 'bg-green-500/10 border-green-500 text-green-500' : 'border-gray-700 text-gray-400 hover:border-gray-600'}`}
           >
             <Eye size={14} /> Analyze
           </button>
        </div>

        {attachedImage && (
          <div className="relative inline-block mb-2 group">
            <img 
              src={`data:image/jpeg;base64,${attachedImage}`} 
              className="h-20 rounded-lg border border-gray-700" 
              alt="preview"
            />
            <button 
              onClick={() => setAttachedImage(null)}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-lg hover:bg-red-600"
            >
              <X size={12} />
            </button>
          </div>
        )}

        <div className="flex gap-3">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-3 text-gray-400 hover:text-white bg-gray-800 rounded-xl hover:bg-gray-700 transition-colors"
          >
            <Upload size={20} />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileUpload}
          />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your message..."
            className="flex-1 bg-gray-800 text-white placeholder-gray-500 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || (!inputValue && !attachedImage)}
            className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatView;