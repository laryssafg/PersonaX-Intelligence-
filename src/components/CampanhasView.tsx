import React, { useState } from "react";
import { 
  Megaphone, Sparkles, Send, Mail, MessageSquare, Bell, Calendar, Eye, Trash2, Check, Smartphone, ArrowRight, Loader2
} from "lucide-react";
import { Campaign } from "../types";

interface CampanhasViewProps {
  campaigns: Campaign[];
  onGenerateCampaign: (name: string, segment: string, channel: string) => Promise<Campaign>;
  onSendCampaign: (id: string) => Promise<void>;
}

export default function CampanhasView({ campaigns, onGenerateCampaign, onSendCampaign }: CampanhasViewProps) {
  // Form states
  const [campName, setCampName] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("VIP Elite");
  const [selectedChannel, setSelectedChannel] = useState("email");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');

  // Generated draft preview state
  const [currentDraft, setCurrentDraft] = useState<Campaign | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const draft = await onGenerateCampaign(campName, selectedSegment, selectedChannel);
      setCurrentDraft(draft);
      setCampName("");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerCampaign = async () => {
    if (!currentDraft) return;
    await onSendCampaign(currentDraft.id);
    
    // update current draft local status to sent
    setCurrentDraft({
      ...currentDraft,
      status: "Sent",
      sentDate: new Date().toISOString()
    });

    alert(`Sucesso! A campanha de marketing foi despachada para todos os clientes pertencentes ao segmento ${currentDraft.segment}.`);
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case "email":
        return <Mail className="w-4 h-4 text-cyan-400" />;
      case "whatsapp":
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case "push":
        return <Bell className="w-4 h-4 text-purple-400" />;
      default:
        return <Megaphone className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6" id="campaigns-container">
      {/* Header and Switch Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Megaphone className="text-primary w-6 h-6" /> Orquestração de Campanhas IA
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Gere copys persuasivas para Email, WhatsApp ou notificações push focadas no comportamento de cada segmento.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-lg shrink-0">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-all ${
              activeTab === 'create' ? "bg-primary text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Gerador IA
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-all ${
              activeTab === 'history' ? "bg-primary text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Histórico ({campaigns.length})
          </button>
        </div>
      </div>

      {activeTab === 'create' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Form Builder */}
          <form onSubmit={handleGenerate} className="cyber-card p-5 space-y-4 lg:col-span-5 flex flex-col justify-between h-fit">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-2">
                <Sparkles className="text-neon-cyan w-5 h-5 animate-pulse" />
                <h3 className="font-display font-bold text-white text-sm uppercase">Novo Disparo com IA</h3>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome de Identificação</label>
                <input 
                  type="text"
                  required
                  placeholder="Ex: Liquidação de Inverno VIP"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50"
                  value={campName}
                  onChange={(e) => setCampName(e.target.value)}
                  id="camp-name-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Segmento Alvo Inteligente</label>
                <select
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-cyan/50"
                  value={selectedSegment}
                  onChange={(e) => setSelectedSegment(e.target.value)}
                  id="camp-segment-select"
                >
                  <option value="VIP Elite">VIP Elite (score 90-150)</option>
                  <option value="Loyal Customers">Loyal Customers (score 65-89)</option>
                  <option value="Promo Hunters">Promo Hunters (score 35-64)</option>
                  <option value="Churn Risk">Churn Risk (score 0-34)</option>
                </select>
                <span className="text-[10px] text-slate-500 block mt-1">Apenas os clientes que estão atualmente nessa faixa receberão o envio.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Canal de Distribuição</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "email", label: "Email", desc: "Assunto + Corpo", icon: Mail },
                    { id: "whatsapp", label: "WhatsApp", desc: "Mensagem Rápida", icon: MessageSquare },
                    { id: "push", label: "Push App", desc: "Notificação Curta", icon: Bell }
                  ].map((chan) => {
                    const Icon = chan.icon;
                    return (
                      <button
                        key={chan.id}
                        type="button"
                        onClick={() => setSelectedChannel(chan.id)}
                        className={`p-3 rounded-lg border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          selectedChannel === chan.id 
                            ? "bg-primary/10 border-neon-cyan text-neon-cyan" 
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                        id={`btn-channel-${chan.id}`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[11px] font-semibold block">{chan.label}</span>
                        <span className="text-[8px] opacity-75">{chan.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 mt-6 bg-gradient-to-r from-primary to-primary-dark hover:opacity-90 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-neon-blue cursor-pointer disabled:opacity-50"
              id="btn-generate-campaign-ai"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Escrevendo Copywriting...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 animate-pulse text-neon-cyan" /> Redigir Campanha com IA
                </>
              )}
            </button>
          </form>

          {/* Right Column: Dynamic Mockup Preview */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            {currentDraft ? (
              <div className="cyber-card p-5 flex-1 flex flex-col justify-between space-y-4" id="campaign-draft-preview">
                {/* Header info */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Rascunho de Campanha IA</span>
                    <h3 className="font-semibold text-white font-sans mt-0.5">{currentDraft.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded uppercase">
                      Alvo: {currentDraft.segment}
                    </span>
                    <span className="text-[10px] font-mono text-neon-cyan bg-cyan-400/10 border border-cyan-400/20 px-2 py-0.5 rounded uppercase">
                      {currentDraft.channel.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* VISUAL DEVICE PREVIEWS */}
                <div className="flex-1 py-4 flex items-center justify-center">
                  {currentDraft.channel === "email" && (
                    /* Email Box Client Simulator */
                    <div className="w-full bg-slate-950 border border-slate-800 rounded-lg overflow-hidden max-w-md font-sans">
                      <div className="bg-slate-900 p-3 border-b border-slate-800 flex items-center gap-2">
                        <div className="flex gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                        </div>
                        <span className="text-xs text-slate-400 font-mono ml-4 truncate">Nova Mensagem de Marketing</span>
                      </div>
                      <div className="p-3 border-b border-slate-800 space-y-1 text-xs text-slate-400 font-mono">
                        <p>De: <span className="text-slate-300">marketing@personax.ai</span></p>
                        <p>Para: <span className="text-slate-300">clientes-{currentDraft.segment.toLowerCase().replace(/\s+/g, '')}@fidelidade.com</span></p>
                        <p className="text-white font-semibold mt-1">
                          Assunto: <span className="text-neon-cyan">{currentDraft.subject}</span>
                        </p>
                      </div>
                      <div className="p-4 text-xs text-slate-300 leading-relaxed bg-slate-900/30 whitespace-pre-wrap max-h-56 overflow-y-auto">
                        {currentDraft.content}
                      </div>
                    </div>
                  )}

                  {currentDraft.channel === "whatsapp" && (
                    /* WhatsApp Bubble simulator */
                    <div className="w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden max-w-sm font-sans relative" style={{ backgroundImage: "radial-gradient(#1e293b 0.5px, transparent 0.5px)", backgroundSize: "12px 12px" }}>
                      <div className="bg-emerald-800/80 p-3 flex items-center justify-between text-white border-b border-emerald-900">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold font-mono">PX</span>
                          <div>
                            <p className="text-xs font-bold">PersonaX Broadcast</p>
                            <p className="text-[8px] text-emerald-300">Online e conectado</p>
                          </div>
                        </div>
                        <Smartphone className="w-4 h-4 text-emerald-200" />
                      </div>
                      <div className="p-4 space-y-4 max-h-56 overflow-y-auto">
                        <div className="bg-emerald-950/90 border border-emerald-900 text-slate-100 text-xs p-3 rounded-lg rounded-tl-none max-w-[85%] leading-relaxed whitespace-pre-wrap relative">
                          {currentDraft.content}
                          <span className="text-[8px] text-emerald-400 block mt-1.5 text-right font-mono">14:02 • Enviado via IA</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentDraft.channel === "push" && (
                    /* Mobile Lockscreen Notification simulator */
                    <div className="w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden max-w-sm p-4 font-sans flex flex-col justify-center items-center py-8">
                      <p className="text-4xl text-slate-300 font-mono font-light mb-4">08:45</p>
                      <p className="text-[10px] text-slate-500 mb-6 font-mono">Segunda-feira, 29 de Junho</p>
                      
                      <div className="w-full bg-slate-900/90 backdrop-blur border border-slate-800 p-3 rounded-xl flex gap-3 shadow-lg">
                        <div className="p-2 rounded bg-primary-dark/40 text-neon-cyan h-fit">
                          <Megaphone className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                            <span className="font-bold text-slate-200">PERSONAX CLIENT</span>
                            <span>agora</span>
                          </div>
                          <p className="text-xs text-white font-semibold mt-1">Oferta Exclusiva</p>
                          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{currentDraft.content}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Form Bottom triggering actions */}
                <div className="border-t border-slate-800/80 pt-4 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-mono">Status: {currentDraft.status === "Sent" ? <span className="text-emerald-400 font-bold">Enviada</span> : "Pronta para Envio"}</span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setCurrentDraft(null)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      Descartar
                    </button>
                    {currentDraft.status !== "Sent" && (
                      <button 
                        onClick={handleTriggerCampaign}
                        className="px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg hover:opacity-95"
                      >
                        <Send className="w-3.5 h-3.5" /> Disparar Campanha
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="cyber-card p-12 text-center text-slate-500 flex-1 flex flex-col items-center justify-center border-dashed border-slate-800">
                <Smartphone className="w-12 h-12 text-slate-700 mb-4" />
                <h4 className="text-slate-400 font-semibold font-display">Aguardando preenchimento...</h4>
                <p className="text-xs text-slate-600 max-w-xs mt-2 leading-relaxed">
                  Insira o nome da campanha, selecione o canal e o segmento desejado e clique em "Redigir Campanha" para ver o preview interativo do dispositivo do cliente.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* History of campaigns view */
        <div className="cyber-card overflow-hidden" id="campaigns-history-list">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400 text-xs uppercase tracking-wider">
                  <th className="px-6 py-4 font-semibold font-sans">Campanha</th>
                  <th className="px-6 py-4 font-semibold font-sans">Canal</th>
                  <th className="px-6 py-4 font-semibold font-sans">Segmento</th>
                  <th className="px-6 py-4 font-semibold font-sans">Criação / Envio</th>
                  <th className="px-6 py-4 font-semibold font-sans">Status</th>
                  <th className="px-6 py-4 font-semibold font-sans text-right">Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300 text-sm">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500 text-sm">
                      Nenhuma campanha disparada ou em rascunho na base do tenant.
                    </td>
                  </tr>
                ) : (
                  [...campaigns].reverse().map((c) => (
                    <tr key={c.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="px-6 py-4 font-semibold text-white">{c.name}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {getChannelIcon(c.channel)}
                          <span className="text-xs font-mono capitalize">{c.channel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-mono font-bold bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">
                          {c.segment}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-400">
                        <div>Criado: {new Date(c.createdAt).toLocaleDateString("pt-BR")}</div>
                        {c.sentDate && (
                          <div className="text-emerald-400 mt-0.5">Enviado: {new Date(c.sentDate).toLocaleDateString("pt-BR")}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {c.status === "Sent" ? (
                          <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-[10px] font-bold font-mono rounded">DISPARADA</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-500/15 border border-amber-500/25 text-amber-400 text-[10px] font-bold font-mono rounded">RASCUNHO</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => {
                            setCurrentDraft(c);
                            setActiveTab('create');
                          }}
                          className="p-1.5 bg-slate-900 border border-slate-800 hover:border-neon-cyan/50 text-slate-400 hover:text-neon-cyan rounded transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
