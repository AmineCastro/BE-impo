
import React, { useState, useRef, useEffect } from 'react';
import { AllocationRecord } from '../types';
import { analyzeAllocations } from '../services/gemini';
import { Send, Bot, User, Loader2, Sparkles, AlertCircle, Terminal } from 'lucide-react';

interface AIAssistantProps {
  data: AllocationRecord[];
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ data }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Console Silvaplan active. Je suis prêt à analyser vos affectations de plants forestiers.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    const aiResponse = await analyzeAllocations(data, userMsg);
    
    setMessages(prev => [...prev, { role: 'assistant', content: aiResponse || "Erreur de traitement réseau." }]);
    setIsLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-14rem)] bg-white rounded-[2rem] border border-slate-100 shadow-2xl overflow-hidden">
      <div className="p-8 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Terminal className="text-emerald-400" size={24} />
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight leading-none italic">Interface Analyse IA</h3>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Gemini 3 Pro Engine</span>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500"></div>
          <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
          <div className="w-2 h-2 rounded-full bg-green-500"></div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-10 space-y-8 bg-slate-50/30">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
              <div className={`p-6 rounded-[1.5rem] text-sm font-medium leading-relaxed shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-slate-900 text-white rounded-tr-none' 
                  : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none'
              }`}>
                {msg.content}
              </div>
              <p className="mt-2 text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                {msg.role === 'user' ? 'Administrateur' : 'Système'}
              </p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-4 items-center text-slate-400 font-black text-[10px] uppercase tracking-widest italic bg-white px-6 py-3 rounded-full border border-slate-100 shadow-sm">
              <Loader2 className="animate-spin" size={14} />
              Calcul en cours...
            </div>
          </div>
        )}
      </div>

      <div className="p-8 bg-white border-t border-slate-100">
        <div className="relative">
          <input
            type="text"
            className="w-full pl-6 pr-20 py-5 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-slate-100 text-slate-900 font-bold transition-all placeholder:text-slate-300"
            placeholder="Interroger la base de données..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-3 bg-slate-900 text-white rounded-xl hover:bg-black disabled:opacity-30 transition-all shadow-lg shadow-slate-200"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
