import React from "react";
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import { 
  DollarSign, Users, TrendingUp, AlertTriangle, ArrowRight, ShieldCheck, Sparkles, Tag, CheckCircle
} from "lucide-react";
import { Client, Purchase, Insight } from "../types";

interface DashboardViewProps {
  clients: Client[];
  purchases: Purchase[];
  insights: Insight[];
  tenantName: string;
  role?: string;
}

export default function DashboardView({ clients, purchases, insights, tenantName, role }: DashboardViewProps) {
  const isMarketing = role === "marketing";

  // Compute metrics
  const activeClients = clients.length;
  const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);
  const ticketMedio = purchases.length > 0 ? totalRevenue / purchases.length : 0;
  
  // Marketing alternate metrics
  const avgScore = clients.length > 0 ? clients.reduce((sum, c) => sum + c.score, 0) / clients.length : 0;
  
  // Churn risk calculation: % of clients in Churn Risk segment
  const churnCount = clients.filter(c => c.segment === "Churn Risk").length;
  const churnRate = activeClients > 0 ? (churnCount / activeClients) * 100 : 0;
  
  // Simulated ROI that fluctuates slightly based on client VIP density
  const vipCount = clients.filter(c => c.segment === "VIP Elite").length;
  const simulatedROI = 3.2 + (vipCount * 0.3);

  // Chart 1: Revenue (or Unit Count for marketing) by Category
  const categoryMap: Record<string, number> = {};
  purchases.forEach(p => {
    if (isMarketing) {
      categoryMap[p.category] = (categoryMap[p.category] || 0) + 1; // Unit count of orders
    } else {
      categoryMap[p.category] = (categoryMap[p.category] || 0) + p.amount; // Revenue
    }
  });
  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

  // Chart 2: Client Segments Distribution
  const segments = ["VIP Elite", "Loyal Customers", "Promo Hunters", "Churn Risk"];
  const segmentColors = {
    "VIP Elite": "#00E5FF", // Neon cyan
    "Loyal Customers": "#1E88E5", // Blue
    "Promo Hunters": "#FBBF24", // Yellow/amber
    "Churn Risk": "#EF4444" // Red
  };
  
  const segmentData = segments.map(seg => ({
    name: seg,
    value: clients.filter(c => c.segment === seg).length
  })).filter(item => item.value > 0);

  // Chart 3: Purchase History or Customer Score for Marketing
  const lineData = purchases.slice(-10).map((p, idx) => {
    if (isMarketing) {
      const clientObj = clients.find(c => c.id === p.clientId || c.name === p.clientName);
      return {
        name: `Contato #${idx + 1}`,
        valor: clientObj ? clientObj.score : 75,
        cliente: p.clientName.split(" ")[0]
      };
    } else {
      return {
        name: `Venda #${idx + 1}`,
        valor: p.amount,
        cliente: p.clientName.split(" ")[0]
      };
    }
  });

  return (
    <div className="space-y-6" id="dashboard-container">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between p-6 bg-gradient-to-r from-cards to-primary-dark/30 rounded-xl border border-primary-dark/40 shadow-neon-blue">
        <div>
          <h2 className="text-2xl font-display font-bold text-white tracking-tight">
            {isMarketing ? (
              <>Dashboard de Marketing <span className="text-neon-cyan font-mono text-xl">PersonaX</span></>
            ) : (
              <>Dashboard Executivo <span className="text-neon-cyan font-mono text-xl">PersonaX</span></>
            )}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            {isMarketing ? (
              <>Visão focada em campanhas, engajamento e comportamento do consumidor para <span className="text-white font-semibold">{tenantName}</span></>
            ) : (
              <>Dados e insights preditivos em tempo real para a empresa <span className="text-white font-semibold">{tenantName}</span></>
            )}
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center gap-2 bg-slate-900/60 backdrop-blur border border-neon-cyan/20 px-4 py-2 rounded-lg">
          <ShieldCheck className="text-neon-cyan w-5 h-5 animate-pulse" />
          <span className="text-xs font-mono text-slate-300">Tenant Seguro e Isolado</span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Clients */}
        <div className="cyber-card p-5 flex items-center justify-between" id="kpi-active-clients">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Clientes Ativos</p>
            <h3 className="text-3xl font-display font-bold text-white mt-2 font-mono">{activeClients}</h3>
            <p className="text-xs text-neon-cyan mt-1 flex items-center gap-1 font-mono">
              <Users className="w-3 h-3" /> Base de dados viva
            </p>
          </div>
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-primary">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Average Ticket or Marketing Engagement */}
        <div className="cyber-card p-5 flex items-center justify-between" id="kpi-average-ticket">
          {isMarketing ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Engajamento Base</p>
              <h3 className="text-3xl font-display font-bold text-white mt-2 font-mono">
                {avgScore.toFixed(0)}<span className="text-sm text-slate-400">/150</span>
              </h3>
              <p className="text-xs text-[#00E5FF] mt-1 flex items-center gap-1 font-mono">
                <Sparkles className="w-3 h-3" /> Score RFM médio geral
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ticket Médio</p>
              <h3 className="text-3xl font-display font-bold text-white mt-2 font-mono">
                R$ {ticketMedio.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-mono">
                <TrendingUp className="w-3 h-3" /> Faturamento: R$ {totalRevenue.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
              </p>
            </div>
          )}
          <div className={`p-3 rounded-lg border ${isMarketing ? "bg-cyan-500/10 border-cyan-500/20 text-[#00E5FF]" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"}`}>
            {isMarketing ? <Tag className="w-6 h-6" /> : <DollarSign className="w-6 h-6" />}
          </div>
        </div>

        {/* KPI 3: Churn Risk */}
        <div className="cyber-card p-5 flex items-center justify-between" id="kpi-churn-risk">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Risco de Churn</p>
            <h3 className="text-3xl font-display font-bold text-white mt-2 font-mono">
              {churnRate.toFixed(1)}%
            </h3>
            <p className={`text-xs mt-1 flex items-center gap-1 font-mono ${churnRate > 25 ? 'text-rose-400' : 'text-slate-400'}`}>
              <AlertTriangle className="w-3 h-3" /> {churnCount} clientes em risco crítico
            </p>
          </div>
          <div className={`p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 ${churnRate > 25 ? 'text-rose-400' : 'text-slate-400'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: ROI das Campanhas */}
        <div className="cyber-card p-5 flex items-center justify-between" id="kpi-campaign-roi">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">ROI Inteligente</p>
            <h3 className="text-3xl font-display font-bold text-white mt-2 font-mono">
              {simulatedROI.toFixed(1)}x
            </h3>
            <p className="text-xs text-neon-cyan mt-1 flex items-center gap-1 font-mono">
              <Sparkles className="w-3 h-3 text-neon-cyan animate-pulse" /> IA otimizando conversão
            </p>
          </div>
          <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-neon-cyan">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Line Chart (Timeline of purchases) */}
        <div className="cyber-card p-5 lg:col-span-2">
          <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="w-1.5 h-3 bg-primary rounded-full"></span> 
            {isMarketing ? "Curva de Engajamento RFM dos Clientes Recentes" : "Vendas Recentes e Trajetória"}
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#121A30", borderColor: "rgba(30,136,229,0.3)", borderRadius: "8px" }}
                  labelStyle={{ color: "#94A3B8" }}
                  itemStyle={{ color: "#00E5FF" }}
                />
                <Line 
                  type="monotone" 
                  dataKey="valor" 
                  stroke="#00E5FF" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: "#121A30", stroke: "#00E5FF", strokeWidth: 2 }}
                  activeDot={{ r: 6 }} 
                  name={isMarketing ? "Score RFM do Cliente" : "Valor da Compra (R$)"}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Pie Chart (Segments Distribution) */}
        <div className="cyber-card p-5">
          <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="w-1.5 h-3 bg-neon-cyan rounded-full"></span> Distribuição dos Segmentos IA
          </h4>
          <div className="h-52 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segmentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {segmentData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={segmentColors[entry.name as keyof typeof segmentColors] || "#1E88E5"} 
                    />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: "#121A30", borderColor: "rgba(0,229,255,0.3)", borderRadius: "8px" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center">
              <span className="text-2xl font-mono font-bold text-white">{activeClients}</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Clientes</span>
            </div>
          </div>
          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 mt-2">
            {segmentData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2 px-1 py-0.5 rounded bg-slate-900/40 border border-slate-800">
                <span 
                  className="w-2.5 h-2.5 rounded-full shrink-0" 
                  style={{ backgroundColor: segmentColors[entry.name as keyof typeof segmentColors] }}
                ></span>
                <div className="overflow-hidden">
                  <p className="text-[10px] text-slate-400 truncate font-sans">{entry.name}</p>
                  <p className="text-xs text-white font-mono font-bold leading-none">{entry.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Live automated insights & top categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Segmented automatic insights */}
        <div className="cyber-card p-5 flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-3 bg-amber-400 rounded-full"></span> Insights Estratégicos IA
              </span>
              <span className="text-[10px] bg-amber-400/15 text-amber-400 px-2 py-0.5 rounded font-mono uppercase animate-pulse">
                Ao Vivo
              </span>
            </h4>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {insights.length === 0 ? (
                <div className="py-6 text-center text-slate-500 text-xs">
                  Nenhum alerta pendente. Novas compras registrarão insights ao vivo.
                </div>
              ) : (
                insights.map((ins) => (
                  <div 
                    key={ins.id} 
                    className={`p-3 rounded-lg border flex items-start gap-3 transition-colors ${
                      ins.type === "success" 
                        ? "bg-emerald-500/5 border-emerald-500/20 text-slate-300" 
                        : ins.type === "warning"
                        ? "bg-amber-500/5 border-amber-500/20 text-slate-300"
                        : "bg-blue-500/5 border-blue-500/20 text-slate-300"
                    }`}
                  >
                    <span className="mt-0.5">
                      {ins.type === "success" && <CheckCircle className="w-4 h-4 text-emerald-400" />}
                      {ins.type === "warning" && <AlertTriangle className="w-4 h-4 text-amber-400" />}
                      {ins.type === "info" && <ShieldCheck className="w-4 h-4 text-primary" />}
                    </span>
                    <div className="flex-1">
                      <p className="text-xs font-sans leading-relaxed">{ins.text}</p>
                      <span className="text-[9px] font-mono text-slate-500 mt-1 block">
                        {new Date(ins.date).toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })} - {new Date(ins.date).toLocaleDateString("pt-BR")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="border-t border-slate-800 pt-3 mt-4 text-center">
            <p className="text-[10px] text-slate-400">
              💡 Dica: Planeje ações direcionadas para os segmentos na guia **Campanhas**.
            </p>
          </div>
        </div>

        {/* Top Product Categories list (Adapted for Marketing to hide finances) */}
        <div className="cyber-card p-5">
          <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="w-1.5 h-3 bg-emerald-400 rounded-full"></span> Categorias de Maior Volume de Conversão
          </h4>
          <div className="space-y-4">
            {categoryData.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                Sem categorias registradas na base.
              </div>
            ) : (
              categoryData.slice(0, 5).map((cat, index) => {
                const totalVal = categoryData.reduce((s, d) => s + d.value, 0);
                const percent = totalVal > 0 ? (cat.value / totalVal) * 100 : 0;
                return (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium font-sans flex items-center gap-2">
                        <span className="text-slate-500 font-mono font-bold">#{index + 1}</span> {cat.name}
                      </span>
                      <span className="text-white font-mono font-bold">
                        {isMarketing ? `${cat.value} transações` : `R$ ${cat.value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div 
                        className="h-full bg-gradient-to-r from-primary to-neon-cyan rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono float-right">
                      {percent.toFixed(1)}% do volume total
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
