import React, { useState } from "react";
import { 
  Sliders, Award, HelpCircle, Activity, Sparkles, ShieldAlert, ArrowRight, CheckCircle, Zap
} from "lucide-react";

export default function SegmentacaoView() {
  // Simulator States
  const [days, setDays] = useState(10);
  const [orders, setOrders] = useState(5);
  const [avgTicket, setAvgTicket] = useState(250);
  const [engagement, setEngagement] = useState(20);

  // Score calculations matching backend
  let recencyScore = 0;
  if (days <= 15) recencyScore = 40;
  else if (days <= 45) recencyScore = 25;
  else if (days <= 90) recencyScore = 10;
  else recencyScore = 0;

  let frequencyScore = 0;
  if (orders >= 8) frequencyScore = 40;
  else if (orders >= 4) frequencyScore = 30;
  else if (orders >= 2) frequencyScore = 15;
  else if (orders === 1) frequencyScore = 5;
  else frequencyScore = 0;

  let ticketScore = 0;
  if (avgTicket >= 350) ticketScore = 40;
  else if (avgTicket >= 150) ticketScore = 25;
  else if (avgTicket >= 50) ticketScore = 10;
  else ticketScore = 5;

  const totalScore = Math.min(150, recencyScore + frequencyScore + ticketScore + engagement);

  // Segment classification
  let segment = "Churn Risk";
  let segmentColor = "text-rose-400 bg-rose-500/10 border-rose-500/20 shadow-rose-900/10";
  let segmentDesc = "Risco iminente de perda. Necessita de campanhas agressivas de reengajamento.";

  if (totalScore >= 90) {
    segment = "VIP Elite";
    segmentColor = "text-cyan-400 bg-cyan-500/10 border-cyan-500/20 shadow-cyan-900/10";
    segmentDesc = "Os clientes mais valiosos e frequentes. Merecem mimos, pré-vendas exclusivas e atendimento prioritário.";
  } else if (totalScore >= 65) {
    segment = "Loyal Customers";
    segmentColor = "text-blue-400 bg-blue-500/10 border-blue-500/20 shadow-blue-900/10";
    segmentDesc = "Compram com frequência consistente. Ofereça programas de fidelidade ou pontos para promovê-los ao VIP Elite.";
  } else if (totalScore >= 35) {
    segment = "Promo Hunters";
    segmentColor = "text-amber-400 bg-amber-500/10 border-amber-500/20 shadow-amber-900/10";
    segmentDesc = "Altamente responsivos a descontos e saldos. Evite comunicação de margem cheia; direcione cupons estratégicos.";
  }

  return (
    <div className="space-y-6" id="segmentation-container">
      {/* Introduction */}
      <div>
        <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
          <Sliders className="text-neon-cyan w-6 h-6" /> Segmentação Preditiva e Regras IA
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          A plataforma utiliza cálculos automatizados baseados em comportamento transacional para agrupar clientes em quatro segmentos operacionais.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Segment Rules Explanations */}
        <div className="space-y-6 lg:col-span-7">
          {/* Rules Card */}
          <div className="cyber-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Activity className="text-primary w-4 h-4" /> Mecanismo de Score RFM
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              O Score IA varia de **0 a 150 pontos** e é recalculado instantaneamente em cada compra com base no somatório das quatro dimensões do comportamento do cliente:
            </p>

            <div className="space-y-3">
              {/* Recency */}
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white font-sans">1. Recência (Tempo desde a última compra)</span>
                  <span className="text-[10px] bg-cyan-400/10 text-cyan-400 px-2 py-0.5 rounded font-mono">Máx: 40 pts</span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2 text-[10px] font-mono text-slate-400">
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span className="text-cyan-400">≤ 15 dias</span><br />40 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>16 a 45 dias</span><br />25 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>46 a 90 dias</span><br />10 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>&gt; 90 dias</span><br />0 pts</div>
                </div>
              </div>

              {/* Frequency */}
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white font-sans">2. Frequência (Quantidade total de compras)</span>
                  <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-mono">Máx: 40 pts</span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2 text-[10px] font-mono text-slate-400">
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span className="text-cyan-400">≥ 8 ordens</span><br />40 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>4 a 7 ordens</span><br />30 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>2 a 3 ordens</span><br />15 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>1 ordem</span><br />5 pts</div>
                </div>
              </div>

              {/* Ticket */}
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white font-sans">3. Ticket Médio (Valor médio por transação)</span>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-mono">Máx: 40 pts</span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2 text-[10px] font-mono text-slate-400">
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span className="text-emerald-400">≥ R$ 350</span><br />40 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>R$ 150 a 349</span><br />25 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>R$ 50 a 149</span><br />10 pts</div>
                  <div className="p-1.5 rounded bg-slate-950 text-center"><span>&lt; R$ 50</span><br />5 pts</div>
                </div>
              </div>

              {/* Engagement */}
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white font-sans">4. Engajamento (Fidelização e Relacionamento)</span>
                  <span className="text-[10px] bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded font-mono">Máx: 30 pts</span>
                </div>
                <p className="text-[10px] text-slate-500 font-sans mt-1">
                  Valor definido no cadastro do cliente ou incrementado em +2 pontos a cada compra, decrescendo caso o cliente fique mais de 60 dias inativo.
                </p>
              </div>
            </div>
          </div>

          {/* Segment Limits Card */}
          <div className="cyber-card p-5">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Award className="text-cyan-400 w-4 h-4" /> Faixas de Classificação
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg">
                <span className="px-2 py-0.5 text-[10px] font-mono bg-cyan-400/15 text-cyan-400 rounded">VIP Elite [90-150 pts]</span>
                <p className="text-xs text-slate-400 mt-2 font-sans leading-normal">Clientes de maior relevância, recomendados para campanhas exclusivas e pré-vendas com margens elevadas.</p>
              </div>
              <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg">
                <span className="px-2 py-0.5 text-[10px] font-mono bg-blue-500/15 text-blue-400 rounded">Loyal Customers [65-89 pts]</span>
                <p className="text-xs text-slate-400 mt-2 font-sans leading-normal">Consumidores constantes. Recomendamos incentivos de recorrência e programas de pontuação.</p>
              </div>
              <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg">
                <span className="px-2 py-0.5 text-[10px] font-mono bg-amber-500/15 text-amber-400 rounded">Promo Hunters [35-64 pts]</span>
                <p className="text-xs text-slate-400 mt-2 font-sans leading-normal">Sensíveis ao preço, reagem ativamente a promoções sazonais, liquidações e cupons fortes.</p>
              </div>
              <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg">
                <span className="px-2 py-0.5 text-[10px] font-mono bg-rose-500/15 text-rose-400 rounded">Churn Risk [0-34 pts]</span>
                <p className="text-xs text-slate-400 mt-2 font-sans leading-normal">Inativos há tempo considerável. Exigem campanhas de reativação urgentes via canais diretos.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Sandbox RFM Simulator */}
        <div className="lg:col-span-5 space-y-6">
          <div className="cyber-card p-5 border-neon-cyan/40 shadow-neon-cyan/10">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
              <Zap className="text-neon-cyan w-5 h-5 animate-pulse" />
              <div>
                <h3 className="font-display font-bold text-white text-sm uppercase">Simulador de Score IA</h3>
                <p className="text-[10px] text-slate-500">Ajuste os parâmetros para simular a classificação de um cliente</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Slider 1: Days since last purchase */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-slate-400">Dias desde a última compra:</span>
                  <span className="text-white font-bold">{days} dias</span>
                </div>
                <input 
                  type="range"
                  min="1"
                  max="120"
                  className="w-full accent-neon-cyan cursor-pointer"
                  value={days}
                  onChange={(e) => setDays(parseInt(e.target.value))}
                  id="sim-days-input"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
                  <span>Recente (1 dia)</span>
                  <span>Inativo (120 dias)</span>
                </div>
              </div>

              {/* Slider 2: Orders Count */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-slate-400">Frequência (Compras Totais):</span>
                  <span className="text-white font-bold">{orders} pedidos</span>
                </div>
                <input 
                  type="range"
                  min="1"
                  max="15"
                  className="w-full accent-primary cursor-pointer"
                  value={orders}
                  onChange={(e) => setOrders(parseInt(e.target.value))}
                  id="sim-orders-input"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
                  <span>1 compra</span>
                  <span>15 compras</span>
                </div>
              </div>

              {/* Slider 3: Average Ticket */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-slate-400">Ticket Médio das Compras:</span>
                  <span className="text-white font-bold">R$ {avgTicket}</span>
                </div>
                <input 
                  type="range"
                  min="10"
                  max="600"
                  step="10"
                  className="w-full accent-emerald-400 cursor-pointer"
                  value={avgTicket}
                  onChange={(e) => setAvgTicket(parseInt(e.target.value))}
                  id="sim-ticket-input"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
                  <span>R$ 10</span>
                  <span>R$ 600</span>
                </div>
              </div>

              {/* Slider 4: Engagement */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-slate-400">Engajamento Extra:</span>
                  <span className="text-white font-bold">{engagement} pontos</span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="30"
                  className="w-full accent-purple-500 cursor-pointer"
                  value={engagement}
                  onChange={(e) => setEngagement(parseInt(e.target.value))}
                  id="sim-engagement-input"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
                  <span>Mínimo (0 pts)</span>
                  <span>Máximo (30 pts)</span>
                </div>
              </div>

              {/* Score breakdown metrics visualizer */}
              <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-900 grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500">
                <div className="flex justify-between border-b border-slate-900 pb-1">
                  <span>Recência:</span>
                  <span className="text-cyan-400">+{recencyScore} pts</span>
                </div>
                <div className="flex justify-between border-b border-slate-900 pb-1">
                  <span>Frequência:</span>
                  <span className="text-primary">+{frequencyScore} pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Ticket Médio:</span>
                  <span className="text-emerald-400">+{ticketScore} pts</span>
                </div>
                <div className="flex justify-between">
                  <span>Engajamento:</span>
                  <span className="text-purple-400">+{engagement} pts</span>
                </div>
              </div>

              {/* Result Frame */}
              <div className={`p-4 rounded-xl border-2 text-center shadow-lg transition-all ${segmentColor}`}>
                <p className="text-xs uppercase tracking-widest font-mono font-semibold">Segmento Resultante</p>
                <h4 className="text-xl font-display font-bold mt-1 uppercase tracking-tight flex items-center justify-center gap-2">
                  <Sparkles className="w-5 h-5 animate-pulse shrink-0" /> {segment}
                </h4>
                <div className="mt-3 py-1 px-3 bg-slate-950/80 rounded-lg inline-block font-mono text-sm border border-slate-800">
                  Score Total: <span className="font-bold text-white">{totalScore}</span> / 150
                </div>
                <p className="text-[11px] mt-3 leading-relaxed font-sans">{segmentDesc}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
