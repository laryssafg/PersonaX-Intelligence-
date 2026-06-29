import React, { useState, useEffect } from "react";
import { 
  Sparkles, RefreshCw, ShoppingCart, CheckCircle, Percent, HelpCircle, ArrowRight, Star
} from "lucide-react";
import { Recommendation } from "../types";

interface RecomendacoesViewProps {
  tenantId: string;
  onFetchRecommendations: () => Promise<Recommendation[]>;
}

export default function RecomendacoesView({ tenantId, onFetchRecommendations }: RecomendacoesViewProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const data = await onFetchRecommendations();
      setRecommendations(data);
      setHasRun(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Run automatically on mount if not loaded
  useEffect(() => {
    if (tenantId) {
      handleGenerate();
    }
  }, [tenantId]);

  return (
    <div className="space-y-6" id="recommendations-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Sparkles className="text-neon-cyan w-6 h-6 animate-pulse" /> Recomendações Inteligentes IA
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Recomendações preditivas de produtos com base no histórico de compras transacional e comportamento do cliente.
          </p>
        </div>
        <button 
          onClick={handleGenerate}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-primary text-white rounded-lg font-sans text-sm font-semibold hover:opacity-90 shadow-neon-cyan/20 border border-neon-cyan/20 cursor-pointer disabled:opacity-50"
          id="btn-recalculate-recommendations"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> 
          {loading ? "Processando IA..." : "Recalcular Sugestões"}
        </button>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="cyber-card p-12 flex flex-col items-center justify-center text-center space-y-4" id="recommendations-loading">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-4 border-slate-900 border-t-neon-cyan animate-spin"></div>
            <Sparkles className="absolute inset-0 m-auto text-neon-cyan w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-white font-semibold font-display">A IA da PersonaX está analisando os dados...</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed">
              Cruzando histórico de compras, ticket médio por cliente, recência e padrões de comportamento do segmento correspondente.
            </p>
          </div>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="cyber-card p-12 text-center text-slate-500 text-sm">
          Sem recomendações disponíveis. Clique em Recalcular Sugestões acima para alimentar a IA.
        </div>
      ) : (
        /* Recommendations Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="recommendations-list">
          {recommendations.map((rec, index) => {
            return (
              <div key={rec.clientId || index} className="cyber-card p-5 flex flex-col justify-between space-y-4 relative overflow-hidden">
                {/* Glow accent */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-neon-cyan/5 rounded-full blur-2xl"></div>

                {/* Card Top */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Cliente Alvo</span>
                    <h3 className="font-semibold text-white font-sans text-base mt-0.5">{rec.clientName}</h3>
                  </div>
                  <div className="flex items-center gap-1.5 bg-cyan-400/10 border border-cyan-400/20 text-neon-cyan px-2.5 py-1 rounded-md font-mono text-xs font-bold">
                    <Percent className="w-3.5 h-3.5" /> {rec.confidence}% Confiança
                  </div>
                </div>

                {/* Recommended Products */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Produtos Sugeridos para Up-Sell/Cross-Sell</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rec.recommendedProducts.map((p, pIdx) => (
                      <span 
                        key={pIdx}
                        className="px-2.5 py-1 bg-slate-900 border border-neon-cyan/30 text-xs font-semibold text-white rounded-md flex items-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5 text-neon-cyan shrink-0" /> {p}
                      </span>
                    ))}
                  </div>
                </div>

                {/* AI Reason explanation */}
                <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-lg">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-neon-cyan uppercase font-semibold">
                    <Star className="w-3.5 h-3.5 shrink-0 animate-spin" style={{ animationDuration: '4s' }} /> Racionalidade IA
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed mt-2">{rec.reason}</p>
                </div>

                {/* Action button */}
                <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-800/40">
                  <span className="text-slate-500 font-mono">Código Recomendação: REC-{Math.floor(rec.confidence * 1.5)}</span>
                  <button 
                    onClick={() => {
                      alert(`Iniciando disparador de oferta de ${rec.recommendedProducts.join(" e ")} para ${rec.clientName}!`);
                    }}
                    className="text-neon-cyan font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Ativar Oferta <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
