import React, { useState } from "react";
import { 
  Share2, Sparkles, Calendar, Plus, Instagram, Linkedin, Facebook, Twitter, Trash2, Eye, CheckCircle, Loader2, Clock, Globe
} from "lucide-react";
import { SocialPost } from "../types";

interface SocialMediaViewProps {
  socialPosts: SocialPost[];
  onGeneratePost: (theme: string, channel: string) => Promise<SocialPost>;
  onPublishPost: (id: string) => Promise<void>;
}

export default function SocialMediaView({ socialPosts, onGeneratePost, onPublishPost }: SocialMediaViewProps) {
  // States
  const [themeInput, setThemeInput] = useState("");
  const [channelInput, setChannelInput] = useState("instagram");
  const [loading, setLoading] = useState(false);
  const [currentDraft, setCurrentDraft] = useState<SocialPost | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!themeInput) return;
    setLoading(true);
    try {
      const draft = await onGeneratePost(themeInput, channelInput);
      setCurrentDraft(draft);
      setThemeInput("");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePublishNow = async () => {
    if (!currentDraft) return;
    await onPublishPost(currentDraft.id);
    
    // update state local status
    setCurrentDraft({
      ...currentDraft,
      status: "Published",
      date: new Date().toISOString()
    });

    alert("Publicação simulada despachada com sucesso! Conexão ativa com API externa de mídia social.");
  };

  const getChannelIcon = (channel: string) => {
    switch (channel.toLowerCase()) {
      case "instagram":
        return <Instagram className="w-5 h-5 text-pink-400" />;
      case "linkedin":
        return <Linkedin className="w-5 h-5 text-blue-400" />;
      case "facebook":
        return <Facebook className="w-5 h-5 text-blue-600" />;
      case "twitter":
        return <Twitter className="w-5 h-5 text-sky-400" />;
      default:
        return <Share2 className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6" id="social-media-container">
      {/* Header */}
      <div>
        <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
          <Share2 className="text-pink-400 w-6 h-6 animate-pulse" /> Inteligência para Redes Sociais e Editorial
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Crie campanhas orgânicas em segundos. Planeje publicações com artes recomendadas, hashtags em alta e agendamento integrado.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Builder */}
        <form onSubmit={handleGenerate} className="cyber-card p-5 space-y-4 lg:col-span-5 flex flex-col justify-between h-fit">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-2">
              <Sparkles className="text-neon-cyan w-5 h-5 animate-pulse" />
              <h3 className="font-display font-bold text-white text-sm uppercase">Planejar Mídia com IA</h3>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Tema da Publicação / Tópico</label>
              <textarea 
                required
                placeholder="Ex: Como nosso fardamento elegante de linho eleva a autoestima corporativa de equipes em reuniões comerciais"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50 h-24 text-slate-300"
                value={themeInput}
                onChange={(e) => setThemeInput(e.target.value)}
                id="social-theme-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Rede Social de Destino</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "instagram", label: "Instagram", icon: Instagram, color: "text-pink-400" },
                  { id: "linkedin", label: "LinkedIn", icon: Linkedin, color: "text-blue-400" },
                  { id: "facebook", label: "Facebook", icon: Facebook, color: "text-blue-600" },
                  { id: "twitter", label: "Twitter/X", icon: Twitter, color: "text-sky-400" }
                ].map((social) => {
                  const Icon = social.icon;
                  return (
                    <button
                      key={social.id}
                      type="button"
                      onClick={() => setChannelInput(social.id)}
                      className={`p-3 rounded-lg border flex items-center gap-2.5 transition-all cursor-pointer ${
                        channelInput === social.id 
                          ? "bg-primary/10 border-primary text-white" 
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                      id={`btn-social-chan-${social.id}`}
                    >
                      <Icon className={`w-4 h-4 ${social.color}`} />
                      <span className="text-xs font-semibold">{social.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 mt-6 bg-gradient-to-r from-pink-500 to-primary hover:opacity-90 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-neon-blue cursor-pointer disabled:opacity-50"
            id="btn-generate-social-ai"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Gerando Linha Editorial...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 animate-pulse text-neon-cyan" /> Gerar Post Social com IA
              </>
            )}
          </button>
        </form>

        {/* Right Column: Dynamic Feed Simulator */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          {currentDraft ? (
            <div className="cyber-card p-5 flex-1 flex flex-col justify-between space-y-4" id="social-draft-preview">
              {/* Header Info */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  {getChannelIcon(currentDraft.channel)}
                  <span className="text-[10px] font-mono text-slate-400 uppercase">Feed Preview • {currentDraft.channel}</span>
                </div>
                <span className="text-[10px] font-mono text-pink-400 bg-pink-400/15 border border-pink-400/25 px-2 py-0.5 rounded uppercase font-bold">
                  {currentDraft.status === "Published" ? "Publicado" : "Planejado"}
                </span>
              </div>

              {/* Feed simulation box */}
              <div className="flex-1 py-4 flex items-center justify-center">
                <div className="w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden max-w-sm font-sans text-slate-300">
                  {/* Fake post profile header */}
                  <div className="p-3 border-b border-slate-900 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-primary flex items-center justify-center font-bold text-white text-[10px] font-mono">PX</div>
                      <div>
                        <p className="font-bold text-white">Negócio Inteligente</p>
                        <p className="text-[8px] text-slate-500 flex items-center gap-1 font-mono">
                          <Globe className="w-2.5 h-2.5" /> Patrocinado • Editorial IA
                        </p>
                      </div>
                    </div>
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                  </div>

                  {/* Artwork specification block */}
                  <div className="p-4 bg-slate-900/60 border-b border-slate-900 text-xs text-slate-400 flex flex-col gap-2">
                    <span className="text-[9px] font-mono text-neon-cyan uppercase font-bold tracking-wider">Visual Recomendado para o Designer:</span>
                    <p className="leading-relaxed bg-slate-950 p-2.5 border border-slate-800 rounded italic">
                      "{currentDraft.content}"
                    </p>
                  </div>

                  {/* Post caption block */}
                  <div className="p-4 text-xs space-y-3 max-h-40 overflow-y-auto bg-slate-900/10">
                    <p className="leading-relaxed whitespace-pre-wrap">{currentDraft.caption}</p>
                    <div className="flex flex-wrap gap-1">
                      {currentDraft.hashtags.map((h, hIdx) => (
                        <span key={hIdx} className="text-primary font-semibold hover:underline">
                          #{h}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Draft actions bottom */}
              <div className="border-t border-slate-800/80 pt-4 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-mono">Agendado para: D+2</span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setCurrentDraft(null)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    Descartar
                  </button>
                  {currentDraft.status !== "Published" && (
                    <button 
                      onClick={handlePublishNow}
                      className="px-4 py-1.5 bg-gradient-to-r from-pink-500 to-pink-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg hover:opacity-95"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Publicar Agora
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="cyber-card p-12 text-center text-slate-500 flex-1 flex flex-col items-center justify-center border-dashed border-slate-800">
              <Share2 className="w-12 h-12 text-slate-700 mb-4 animate-pulse" />
              <h4 className="text-slate-400 font-semibold font-display">Simulador de Feed Ativo</h4>
              <p className="text-xs text-slate-600 max-w-xs mt-2 leading-relaxed">
                Digite um tópico ou tema comercial, selecione a rede social de destino e clique em "Gerar Post" para obter a melhor copy e recomendações de design visual.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Editorial Calendar History Table */}
      <div className="cyber-card p-5" id="social-calendar-history">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Calendar className="text-primary w-4 h-4" /> Calendário Editorial Planejado
        </h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/20 text-slate-400 uppercase tracking-wider">
                <th className="px-4 py-3 font-semibold font-sans">Rede</th>
                <th className="px-4 py-3 font-semibold font-sans">Título / Tema do Post</th>
                <th className="px-4 py-3 font-semibold font-sans">Recomendação Visual</th>
                <th className="px-4 py-3 font-semibold font-sans">Data Execução</th>
                <th className="px-4 py-3 font-semibold font-sans">Status</th>
                <th className="px-4 py-3 font-semibold font-sans text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-slate-300">
              {socialPosts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-sans">
                    Nenhum post agendado no calendário editorial atual.
                  </td>
                </tr>
              ) : (
                [...socialPosts].reverse().map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-mono capitalize">
                        {getChannelIcon(p.channel)}
                        <span>{p.channel}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-white max-w-[150px] truncate">{p.title}</td>
                    <td className="px-4 py-3 text-slate-400 max-w-[200px] truncate italic">"{p.content}"</td>
                    <td className="px-4 py-3 font-mono text-slate-400">
                      {new Date(p.date).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-4 py-3">
                      {p.status === "Published" ? (
                        <span className="px-1.5 py-0.5 bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 font-bold font-mono rounded text-[9px]">PUBLICADO</span>
                      ) : (
                        <span className="px-1.5 py-0.5 bg-cyan-500/15 border border-cyan-500/25 text-neon-cyan font-bold font-mono rounded text-[9px]">AGENDADO</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setCurrentDraft(p);
                        }}
                        className="p-1 text-slate-400 hover:text-neon-cyan border border-slate-800 hover:border-neon-cyan/40 bg-slate-900 rounded cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
