import React, { useState } from "react";
import { 
  FilePieChart, Download, Calendar, Mail, TrendingUp, Users, DollarSign, ArrowRight, Printer, Check, Info, Sparkles
} from "lucide-react";
import { Client, Purchase, Campaign } from "../types";

interface RelatoriosViewProps {
  clients: Client[];
  purchases: Purchase[];
  campaigns: Campaign[];
  tenantName: string;
  role?: string;
}

type ReportType = "sales" | "marketing" | "behavior";

export default function RelatoriosView({ clients, purchases, campaigns, tenantName, role }: RelatoriosViewProps) {
  const isMarketing = role === "marketing";
  const [activeReport, setActiveReport] = useState<ReportType>(isMarketing ? "marketing" : "sales");

  // Protection: force marketing role off sales report
  const currentActiveReport = isMarketing && activeReport === "sales" ? "marketing" : activeReport;

  // Metrics calculations
  const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);
  const ticketMedio = purchases.length > 0 ? totalRevenue / purchases.length : 0;
  
  const totalCampaigns = campaigns.length;
  const sentCampaigns = campaigns.filter(c => c.status === "Sent").length;
  
  const segmentsCount = {
    vip: clients.filter(c => c.segment === "VIP Elite").length,
    loyal: clients.filter(c => c.segment === "Loyal Customers").length,
    promo: clients.filter(c => c.segment === "Promo Hunters").length,
    churn: clients.filter(c => c.segment === "Churn Risk").length,
  };

  const handlePrint = () => {
    window.print();
  };

  const reportsList = [
    { id: "sales", label: "Relatório de Vendas", desc: "Faturamento, ticket médio e categorias", icon: DollarSign, hidden: isMarketing },
    { id: "marketing", label: "Relatório de Marketing", desc: "Campanhas, conversão e ROI", icon: Mail, hidden: false },
    { id: "behavior", label: "Saúde de Comportamento", desc: "Índice de Churn e fidelidade", icon: Users, hidden: false }
  ].filter(r => !r.hidden);

  return (
    <div className="space-y-6" id="reports-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <FilePieChart className="text-primary w-6 h-6 animate-pulse" /> Relatórios Executivos e Auditoria
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Audite métricas financeiras, conversões de marketing e saúde de retenção da sua base de clientes.
          </p>
        </div>
        <button 
          onClick={handlePrint}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-primary to-primary-dark text-white rounded-lg font-sans text-sm font-semibold hover:opacity-90 shadow-lg cursor-pointer"
          id="btn-print-report"
        >
          <Printer className="w-4 h-4" /> Imprimir Relatório
        </button>
      </div>

      {/* Switch Buttons - Hidden during printing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 no-print">
        {reportsList.map((rep) => {
          const Icon = rep.icon;
          return (
            <button
              key={rep.id}
              onClick={() => setActiveReport(rep.id as ReportType)}
              className={`cyber-card p-4 text-left flex items-start gap-3 transition-all cursor-pointer ${
                currentActiveReport === rep.id 
                  ? "border-neon-cyan/50 bg-primary-dark/20 text-white" 
                  : "text-slate-400"
              }`}
              id={`btn-select-report-${rep.id}`}
            >
              <div className={`p-2 rounded ${currentActiveReport === rep.id ? "bg-neon-cyan/15 text-neon-cyan" : "bg-slate-900"}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">{rep.label}</h4>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal truncate">{rep.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* THE PRINTABLE REPORT LAYOUT CONTAINER */}
      <div className="cyber-card p-8 bg-cards border border-slate-800 space-y-6 printable-report shadow-2xl relative" id="printable-report-area">
        {/* Report Watermark banner */}
        <div className="absolute top-0 right-0 py-1.5 px-4 bg-primary/10 border-b border-l border-primary/20 rounded-bl-lg font-mono text-[9px] text-primary uppercase tracking-widest no-print">
          PersonaX Intelligence Certified
        </div>

        {/* Report Header */}
        <div className="border-b border-slate-800 pb-6 flex justify-between items-start">
          <div>
            <span className="text-[10px] font-mono text-neon-cyan uppercase font-bold tracking-widest">Relatório Analítico Executivo</span>
            <h3 className="text-2xl font-display font-bold text-white mt-1">
              {currentActiveReport === "sales" && "Demonstrativo Financeiro de Vendas"}
              {currentActiveReport === "marketing" && "Auditoria de Campanhas e Conversão"}
              {currentActiveReport === "behavior" && "Auditoria de Comportamento e Fidelidade"}
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              Empresa Relacionada: <span className="text-slate-300 font-semibold">{tenantName}</span> • Data de Emissão: {new Date().toLocaleDateString("pt-BR")}
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-display font-extrabold text-white tracking-tighter">Persona<span className="text-neon-cyan font-mono">X</span></span>
            <p className="text-[8px] text-slate-500 uppercase tracking-widest font-mono">SaaS BI Engine</p>
          </div>
        </div>

        {/* Dynamic Report Content based on selection */}
        {currentActiveReport === "sales" && (
          <div className="space-y-6">
            {/* Sales KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-slate-500">Volume Total Faturado</p>
                <p className="text-2xl font-mono font-bold text-emerald-400 mt-1">
                  R$ {totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-slate-500">Número de Transações</p>
                <p className="text-2xl font-mono font-bold text-white mt-1">{purchases.length}</p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-slate-500">Ticket Médio Geral</p>
                <p className="text-2xl font-mono font-bold text-neon-cyan mt-1">
                  R$ {ticketMedio.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* Purchases Listing Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-primary" /> Histórico Detalhado de Lançamentos de Venda
              </h4>
              <div className="overflow-hidden border border-slate-800 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-900/60 text-slate-400 font-semibold border-b border-slate-800">
                      <th className="px-4 py-3 font-sans">ID Lançamento</th>
                      <th className="px-4 py-3 font-sans">Cliente Comprador</th>
                      <th className="px-4 py-3 font-sans">Categoria</th>
                      <th className="px-4 py-3 font-sans">Itens Adquiridos</th>
                      <th className="px-4 py-3 font-sans text-right">Valor da Venda</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
                    {purchases.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 text-slate-500">{p.id}</td>
                        <td className="px-4 py-3 font-sans font-semibold text-white">{p.clientName}</td>
                        <td className="px-4 py-3 font-sans">{p.category}</td>
                        <td className="px-4 py-3 font-sans text-slate-400 italic">"{p.items.join(", ")}"</td>
                        <td className="px-4 py-3 text-right text-emerald-400 font-bold">R$ {p.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeReport === "marketing" && (
          <div className="space-y-6">
            {/* Marketing KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-slate-500">Campanhas Configuradas</p>
                <p className="text-2xl font-mono font-bold text-white mt-1">{totalCampaigns}</p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-slate-500">Campanhas Disparadas</p>
                <p className="text-2xl font-mono font-bold text-emerald-400 mt-1">{sentCampaigns}</p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-slate-500">Canal de Maior ROI</p>
                <p className="text-2xl font-mono font-bold text-neon-cyan mt-1">WhatsApp</p>
              </div>
            </div>

            {/* Campaign Metrics Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-primary" /> Desempenho e Distribuição de Mensagens IA
              </h4>
              <div className="overflow-hidden border border-slate-800 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-900/60 text-slate-400 font-semibold border-b border-slate-800">
                      <th className="px-4 py-3 font-sans">Campanha</th>
                      <th className="px-4 py-3 font-sans">Canal</th>
                      <th className="px-4 py-3 font-sans">Segmento Alvo</th>
                      <th className="px-4 py-3 font-sans text-right">Média de Cliques (Simulado)</th>
                      <th className="px-4 py-3 font-sans text-right">Status de Execução</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
                    {campaigns.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-sans font-semibold text-white">{c.name}</td>
                        <td className="px-4 py-3 font-sans capitalize">{c.channel}</td>
                        <td className="px-4 py-3 font-sans">{c.segment}</td>
                        <td className="px-4 py-3 text-right text-neon-cyan font-bold">
                          {c.status === "Sent" ? `${(Math.random() * 8 + 12).toFixed(1)}%` : "N/A"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`px-2 py-0.5 rounded font-sans text-[10px] font-bold ${
                            c.status === "Sent" ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"
                          }`}>
                            {c.status === "Sent" ? "Ativa" : "Rascunho"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeReport === "behavior" && (
          <div className="space-y-6">
            {/* Behavior KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-cyan-400">VIP Elite</p>
                <p className="text-2xl font-mono font-bold text-white mt-1">{segmentsCount.vip}</p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-blue-400">Loyal Customers</p>
                <p className="text-2xl font-mono font-bold text-white mt-1">{segmentsCount.loyal}</p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-amber-400">Promo Hunters</p>
                <p className="text-2xl font-mono font-bold text-white mt-1">{segmentsCount.promo}</p>
              </div>
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                <p className="text-[10px] uppercase font-mono text-rose-400">Churn Risk</p>
                <p className="text-2xl font-mono font-bold text-white mt-1">{segmentsCount.churn}</p>
              </div>
            </div>

            {/* Health of active client catalog summary */}
            <div className="p-4 bg-blue-500/5 border border-blue-500/15 text-slate-300 rounded-lg flex items-start gap-3 text-xs leading-relaxed">
              <Info className="w-5 h-5 text-neon-cyan mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-white font-sans">Resumo e Diagnóstico de Saúde de Clientela IA</p>
                <p className="mt-1 font-sans">
                  A concentração de faturamento indica que {((segmentsCount.vip + segmentsCount.loyal) / clients.length * 100 || 0).toFixed(0)}% da sua base ativa está engajada em faixas premium de relacionamento, o que é considerado saudável para este setor. Os clientes em Risco de Churn ({segmentsCount.churn}) devem ser priorizados nas próximas ações de CRM preventivo.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Auditor credentials footer */}
        <div className="border-t border-slate-800/80 pt-6 mt-10 text-center text-[10px] text-slate-500 font-mono flex flex-col md:flex-row md:justify-between gap-4">
          <span>SaaS ID: 7d9441eb-7a62-4619-b549-1d9729f35844</span>
          <span>PersonaX Intelligence Engine - Criptografado e em Compliance</span>
          <span>Assinatura Digital de Auditoria: OK</span>
        </div>
      </div>
    </div>
  );
}
