import React, { useState, useRef, useEffect } from "react";
import { 
  MessageSquareCode, Send, Sparkles, AlertTriangle, Building, ArrowRight, Loader2, RefreshCw, Star
} from "lucide-react";
import { ChatMessage } from "../types";

interface AdvisorViewProps {
  tenantId: string;
  onSendMessageToAdvisor: (message: string, history: ChatMessage[]) => Promise<string>;
}

export default function AdvisorView({ tenantId, onSendMessageToAdvisor }: AdvisorViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "assistant",
      text: "Olá! Sou seu Advisor de Inteligência Executiva da PersonaX. Analisei todos os dados de vendas, faturamento de produtos e segmentação comportamental do seu tenant em tempo real.\n\nComo posso ajudar você a acelerar suas estratégias de vendas, reter clientes VIPs ou reengajar clientes inativos hoje?",
      timestamp: new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || loading) return;

    // Add user message
    const userMsg: ChatMessage = {
      sender: "user",
      text: text,
      timestamp: new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const reply = await onSendMessageToAdvisor(text, messages);
      
      const assistantMsg: ChatMessage = {
        sender: "assistant",
        text: reply,
        timestamp: new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })
      };
      
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  const suggestionPrompts = [
    { title: "Qual segmento gera mais receita?", text: "Qual dos meus segmentos IA gera mais receita acumulada e como posso explorá-lo melhor?" },
    { title: "Por que minhas vendas caíram?", text: "Por que as vendas podem cair e o que meus dados de churn risk revelam sobre meus pontos fracos?" },
    { title: "Como reengajar clientes inativos?", text: "Gere um plano de ação estratégico imediato para reengajar os clientes que estão no segmento Churn Risk." }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-180px)] min-h-[500px]" id="advisor-container">
      {/* Left panel: Quick Actions and Context */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {/* Suggestion Prompts */}
        <div className="cyber-card p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Star className="text-neon-cyan w-4 h-4" /> Perguntas Frequentes
          </h3>
          <p className="text-xs text-slate-500 leading-normal font-sans">
            Selecione uma pergunta frequente estruturada para auditar seus dados transacionais instantaneamente via LLM:
          </p>

          <div className="space-y-2">
            {suggestionPrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p.text)}
                disabled={loading}
                className="w-full p-3 bg-slate-900/60 hover:bg-primary-dark/20 border border-slate-800 hover:border-neon-cyan/30 text-left rounded-lg text-xs font-sans text-slate-300 leading-normal transition-all flex items-start gap-2 cursor-pointer disabled:opacity-50"
                id={`btn-suggest-prompt-${idx}`}
              >
                <MessageSquareCode className="w-4 h-4 text-neon-cyan shrink-0 mt-0.5" />
                <span>{p.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Security context card */}
        <div className="cyber-card p-5 bg-gradient-to-b from-cards to-slate-950/60 space-y-3 mt-auto">
          <div className="flex items-center gap-2">
            <Building className="text-primary w-4 h-4" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Compliance de Tenant</h4>
          </div>
          <p className="text-[10px] text-slate-500 leading-relaxed">
            As respostas geradas utilizam isolamento estrito de dados (Multi-Tenant). A IA da PersonaX não lê registros de outras empresas sob nenhuma circunstância.
          </p>
        </div>
      </div>

      {/* Right panel: Chat Message Window */}
      <div className="lg:col-span-8 cyber-card flex flex-col overflow-hidden h-full border-neon-cyan/15">
        {/* Header chatbot info */}
        <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-neon-cyan flex items-center justify-center font-bold text-white text-xs">AI</div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-cards"></span>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">IA Advisor Executivo</h4>
              <p className="text-[10px] text-slate-500 font-mono">Modelo Ativo: Gemini 3.5 Flash</p>
            </div>
          </div>
          <button 
            onClick={() => {
              if (window.confirm("Deseja reiniciar a conversa com o Advisor IA?")) {
                setMessages([
                  {
                    sender: "assistant",
                    text: "Olá! Conversa reiniciada. Como posso ajudar com novas análises de faturamento e comportamento hoje?",
                    timestamp: new Date().toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })
                  }
                ]);
              }
            }}
            className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Reiniciar Chat"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Messages List Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[calc(100vh-320px)]" id="chat-messages-area">
          {messages.map((m, idx) => {
            const isUser = m.sender === "user";
            return (
              <div key={idx} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-xl p-4 text-xs leading-relaxed font-sans shadow-lg ${
                  isUser 
                    ? "bg-primary text-white rounded-tr-none" 
                    : "bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none"
                }`}>
                  {/* Markdown or normal format text */}
                  <div className="whitespace-pre-wrap leading-relaxed">
                    {m.text}
                  </div>
                  <span className={`text-[8px] font-mono block mt-2 text-right ${isUser ? "text-slate-300" : "text-slate-500"}`}>
                    {m.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Loading loader bubble */}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-900 border border-slate-800 rounded-xl rounded-tl-none p-4 max-w-[80%] flex items-center gap-3">
                <Loader2 className="w-4 h-4 text-neon-cyan animate-spin shrink-0" />
                <span className="text-[11px] text-slate-400 font-mono animate-pulse">
                  Advisor está estruturando a análise de dados...
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area bottom */}
        <div className="p-4 bg-slate-900/40 border-t border-slate-800 flex gap-2">
          <input 
            type="text"
            placeholder="Pergunte sobre seus clientes, ticket médio, ou reativação de churn..."
            disabled={loading}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-xs text-slate-200 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            id="chat-input-box"
          />
          <button 
            onClick={() => handleSend()}
            disabled={loading || !inputMessage.trim()}
            className="px-4 py-3 bg-gradient-to-r from-cyan-500 to-primary hover:opacity-90 text-white rounded-lg flex items-center justify-center cursor-pointer disabled:opacity-50 shadow-neon-cyan/15"
            id="btn-send-message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
