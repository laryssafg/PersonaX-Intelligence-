import React, { useState } from "react";
import { 
  Users, Plus, Search, DollarSign, Calendar, Tag, Trash2, ShoppingCart, UserCheck, Eye, Sparkles, X, CheckCircle
} from "lucide-react";
import { Client, Purchase } from "../types";

interface ClientesViewProps {
  clients: Client[];
  purchases: Purchase[];
  onAddClient: (clientData: any) => Promise<void>;
  onRegisterPurchase: (purchaseData: any) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
}

export default function ClientesView({ clients, purchases, onAddClient, onRegisterPurchase, onDeleteClient }: ClientesViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("All");
  
  // Forms states
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [targetClient, setTargetClient] = useState<Client | null>(null);

  // New Client Form
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientCity, setNewClientCity] = useState("");
  const [newClientEngagement, setNewClientEngagement] = useState(15);

  // New Purchase Form
  const [purchaseAmount, setPurchaseAmount] = useState("");
  const [purchaseCategory, setPurchaseCategory] = useState("Moda & Varejo");
  const [purchaseItems, setPurchaseItems] = useState("");

  const [notification, setNotification] = useState<string | null>(null);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName || !newClientEmail) return;

    await onAddClient({
      name: newClientName,
      email: newClientEmail,
      city: newClientCity,
      engagement: newClientEngagement
    });

    setNewClientName("");
    setNewClientEmail("");
    setNewClientCity("");
    setNewClientEngagement(15);
    setIsClientModalOpen(false);

    triggerNotification("Cliente registrado com sucesso na base de dados!");
  };

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClient || !purchaseAmount || !purchaseItems) return;

    const itemsArray = purchaseItems.split(",").map(i => i.trim()).filter(i => i.length > 0);

    await onRegisterPurchase({
      clientId: targetClient.id,
      amount: parseFloat(purchaseAmount),
      category: purchaseCategory,
      items: itemsArray
    });

    setPurchaseAmount("");
    setPurchaseItems("");
    setIsPurchaseModalOpen(false);
    setTargetClient(null);

    triggerNotification("Compra registrada! O Score IA foi recalculado e o segmento atualizado.");
  };

  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Filters
  const filteredClients = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          c.city.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSegment = selectedSegment === "All" || c.segment === selectedSegment;
    return matchesSearch && matchesSegment;
  });

  const getSegmentBadge = (segment: string) => {
    switch (segment) {
      case "VIP Elite":
        return <span className="px-2 py-1 text-xs font-mono font-bold bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 rounded">VIP Elite</span>;
      case "Loyal Customers":
        return <span className="px-2 py-1 text-xs font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">Leal</span>;
      case "Promo Hunters":
        return <span className="px-2 py-1 text-xs font-mono font-bold bg-amber-400/10 text-amber-400 border border-amber-400/20 rounded">Promo Hunter</span>;
      case "Churn Risk":
        return <span className="px-2 py-1 text-xs font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded">Risco Churn</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6" id="clients-container">
      {/* Floating alert notification */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 p-4 bg-slate-900 border-2 border-neon-cyan text-white rounded-xl shadow-2xl animate-bounce" id="clients-floating-notif">
          <CheckCircle className="text-neon-cyan w-6 h-6 shrink-0" />
          <div>
            <p className="text-xs text-slate-400 font-mono font-semibold uppercase tracking-wider">Sistema Inteligente</p>
            <p className="text-sm font-sans mt-0.5">{notification}</p>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Users className="text-primary w-6 h-6" /> Base Inteligente de Clientes
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Lista de clientes, análise de faturamento acumulado e recalculo de score RFM em tempo real.
          </p>
        </div>
        <button 
          onClick={() => setIsClientModalOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-primary to-primary-dark text-white rounded-lg font-sans text-sm font-semibold hover:opacity-90 glow-btn-blue shadow-neon-blue cursor-pointer"
          id="btn-add-client-modal"
        >
          <Plus className="w-4 h-4" /> Cadastrar Cliente
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
          <input 
            type="text"
            placeholder="Pesquisar por nome, email ou cidade..."
            className="w-full bg-cards border border-slate-800 rounded-lg pl-10 pr-4 py-2.5 text-sm text-slate-300 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            id="clients-search-input"
          />
        </div>

        {/* Segment Filter pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-slate-500 uppercase tracking-wider mr-1">Filtrar Segmento:</span>
          {["All", "VIP Elite", "Loyal Customers", "Promo Hunters", "Churn Risk"].map((seg) => (
            <button
              key={seg}
              onClick={() => setSelectedSegment(seg)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold border transition-all ${
                selectedSegment === seg 
                  ? "bg-primary/20 border-primary text-neon-cyan" 
                  : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {seg === "All" ? "Todos" : seg}
            </button>
          ))}
        </div>
      </div>

      {/* Main Clients Table */}
      <div className="cyber-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold font-sans">Cliente & Local</th>
                <th className="px-6 py-4 font-semibold font-sans">Score IA</th>
                <th className="px-6 py-4 font-semibold font-sans">Segmento</th>
                <th className="px-6 py-4 font-semibold font-sans">Total Gasto</th>
                <th className="px-6 py-4 font-semibold font-sans">Última Compra</th>
                <th className="px-6 py-4 font-semibold font-sans text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 text-sm">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 text-sm">
                    Nenhum cliente encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredClients.map((c) => {
                  return (
                    <tr key={c.id} className="hover:bg-slate-900/40 transition-colors">
                      {/* Name & Local */}
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-white font-sans">{c.name}</p>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">{c.email} • {c.city}</p>
                        </div>
                      </td>

                      {/* Score bar */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono font-bold text-white bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                            {c.score}
                          </span>
                          <div className="w-24 bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
                            <div 
                              className="h-full bg-gradient-to-r from-primary to-neon-cyan"
                              style={{ width: `${(c.score / 150) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>

                      {/* Segment */}
                      <td className="px-6 py-4">
                        {getSegmentBadge(c.segment)}
                      </td>

                      {/* Total Spent */}
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-mono font-bold text-emerald-400">
                            R$ {c.totalSpent.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">{c.purchaseCount} compras registradas</p>
                        </div>
                      </td>

                      {/* Last Purchase Date */}
                      <td className="px-6 py-4">
                        <span className="text-xs text-slate-400 font-mono">
                          {c.lastPurchaseDate !== "-" 
                            ? new Date(c.lastPurchaseDate).toLocaleDateString("pt-BR") 
                            : "Sem histórico"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Add Purchase Button */}
                          <button 
                            onClick={() => {
                              setTargetClient(c);
                              setIsPurchaseModalOpen(true);
                            }}
                            className="p-2 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/25 text-emerald-400 rounded-md transition-colors tooltip cursor-pointer"
                            title="Registrar Nova Compra"
                            id={`btn-add-purchase-${c.id}`}
                          >
                            <ShoppingCart className="w-4 h-4" />
                          </button>

                          {/* Delete Button */}
                          <button 
                            onClick={() => {
                              if (window.confirm(`Tem certeza que deseja excluir ${c.name}? Todas as compras associadas também serão apagadas.`)) {
                                onDeleteClient(c.id);
                              }
                            }}
                            className="p-2 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/25 text-rose-400 rounded-md transition-colors cursor-pointer"
                            title="Remover Cliente"
                            id={`btn-delete-client-${c.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD CLIENT */}
      {isClientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm" id="modal-add-client">
          <div className="bg-cards border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/40">
              <h3 className="font-display font-bold text-white text-lg flex items-center gap-2">
                <UserCheck className="text-primary w-5 h-5" /> Cadastrar Novo Cliente
              </h3>
              <button onClick={() => setIsClientModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateClient} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome Completo *</label>
                <input 
                  type="text"
                  required
                  placeholder="Ex: Lucas Silva"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  id="input-client-name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Endereço de E-mail *</label>
                <input 
                  type="email"
                  required
                  placeholder="Ex: lucas@gmail.com"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50"
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  id="input-client-email"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Cidade de Residência</label>
                <input 
                  type="text"
                  placeholder="Ex: São Paulo"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50"
                  value={newClientCity}
                  onChange={(e) => setNewClientCity(e.target.value)}
                  id="input-client-city"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex justify-between">
                  <span>Pontuação de Engajamento Base</span>
                  <span className="text-neon-cyan font-mono">{newClientEngagement} pts</span>
                </label>
                <input 
                  type="range"
                  min="0"
                  max="30"
                  className="w-full accent-neon-cyan cursor-pointer"
                  value={newClientEngagement}
                  onChange={(e) => setNewClientEngagement(parseInt(e.target.value))}
                  id="input-client-engagement"
                />
                <span className="text-[10px] text-slate-500 block mt-1">Garante um score inicial baseado na fidelidade ou relacionamento pré-existente.</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsClientModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:opacity-95 shadow-neon-blue cursor-pointer"
                  id="btn-submit-client"
                >
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTER PURCHASE */}
      {isPurchaseModalOpen && targetClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm" id="modal-add-purchase">
          <div className="bg-cards border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/40">
              <h3 className="font-display font-bold text-white text-lg flex items-center gap-2">
                <ShoppingCart className="text-emerald-400 w-5 h-5" /> Registrar Venda de Produto
              </h3>
              <button onClick={() => {
                setIsPurchaseModalOpen(false);
                setTargetClient(null);
              }} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-3 bg-slate-900/60 border-b border-slate-800/40 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Cliente Destino</p>
                <p className="text-sm font-semibold text-white">{targetClient.name}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Segmento Atual</p>
                <p className="text-xs">{getSegmentBadge(targetClient.segment)}</p>
              </div>
            </div>
            <form onSubmit={handleCreatePurchase} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Valor da Compra (R$) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-xs">R$</span>
                  <input 
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="Ex: 249.90"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50 font-mono"
                    value={purchaseAmount}
                    onChange={(e) => setPurchaseAmount(e.target.value)}
                    id="input-purchase-amount"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Categoria do Produto</label>
                <input 
                  type="text"
                  placeholder="Ex: Roupas Femininas, Eletrônicos"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50"
                  value={purchaseCategory}
                  onChange={(e) => setPurchaseCategory(e.target.value)}
                  id="input-purchase-category"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Itens Comprados (separados por vírgula) *</label>
                <textarea 
                  required
                  placeholder="Ex: Blazer Azul-Marinho, Cinto Couro Nobre"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50 h-20"
                  value={purchaseItems}
                  onChange={(e) => setPurchaseItems(e.target.value)}
                  id="input-purchase-items"
                />
              </div>

              <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg flex items-start gap-2">
                <Sparkles className="text-neon-cyan w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
                <p className="text-[10px] text-slate-400 leading-normal font-sans">
                  **Gatilho Inteligente:** Ao salvar, o sistema recalculará a recência, frequência e ticket médio do cliente, atualizando seu Score IA e categoria de forma transparente e emitindo um insight estratégico.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => {
                    setIsPurchaseModalOpen(false);
                    setTargetClient(null);
                  }}
                  className="px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-emerald-700 text-white rounded-lg text-sm font-semibold hover:opacity-95 shadow-lg cursor-pointer"
                  id="btn-submit-purchase"
                >
                  Confirmar Venda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
