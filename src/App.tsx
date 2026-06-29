import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, Users, Sliders, Sparkles, Megaphone, Share2, FilePieChart, 
  MessageSquareCode, Settings, Building, ShieldAlert, Award, Star, RefreshCw, ChevronRight, UserCheck, AlertCircle, Sparkle
} from "lucide-react";
import { Tenant, Client, Purchase, Campaign, SocialPost, Insight, ChatMessage, Recommendation, UserRole } from "./types";

// Import Views
import DashboardView from "./components/DashboardView";
import ClientesView from "./components/ClientesView";
import SegmentacaoView from "./components/SegmentacaoView";
import RecomendacoesView from "./components/RecomendacoesView";
import CampanhasView from "./components/CampanhasView";
import SocialMediaView from "./components/SocialMediaView";
import RelatoriosView from "./components/RelatoriosView";
import AdvisorView from "./components/AdvisorView";
import ConfiguracoesView from "./components/ConfiguracoesView";

export default function App() {
  // Multi-tenant Navigation & States
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string>("tenant-1");
  const [activeRole, setActiveRole] = useState<UserRole>("COMPANY_MANAGER");
  const [activeMenu, setActiveMenu] = useState<string>("Dashboard");

  // Loaded Tenant Data
  const [clients, setClients] = useState<Client[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Get active tenant details
  const activeTenant = tenants.find(t => t.id === activeTenantId);

  // Fetch Tenants list
  const fetchTenants = async () => {
    try {
      const res = await fetch("/api/tenants");
      if (res.ok) {
        const data = await res.json();
        setTenants(data);
      }
    } catch (err) {
      console.error("Error fetching tenants:", err);
    }
  };

  // Fetch specific tenant data
  const fetchTenantData = async (tenantId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/data?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setClients(data.clients || []);
        setPurchases(data.purchases || []);
        setCampaigns(data.campaigns || []);
        setSocialPosts(data.socialPosts || []);
        setInsights(data.insights || []);
        setProducts(data.products || []);
      }
    } catch (err) {
      console.error("Error fetching tenant data:", err);
    } finally {
      setLoading(false);
    }
  };

  // On mount
  useEffect(() => {
    fetchTenants().then(() => {
      fetchTenantData(activeTenantId);
    });
  }, []);

  // On active tenant change
  const handleSwitchTenant = (id: string) => {
    setActiveTenantId(id);
    fetchTenantData(id);
  };

  // Manual data reload trigger
  const handleReload = async () => {
    setRefreshing(true);
    await fetchTenants();
    await fetchTenantData(activeTenantId);
    setRefreshing(false);
  };

  // API Call: Add Client
  const handleAddClient = async (clientData: any) => {
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...clientData, tenantId: activeTenantId })
      });
      if (res.ok) {
        await fetchTenantData(activeTenantId);
      }
    } catch (err) {
      console.error("Failed to add client:", err);
    }
  };

  // API Call: Register purchase (updates score & reclassifies client on the fly)
  const handleRegisterPurchase = async (purchaseData: any) => {
    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...purchaseData, tenantId: activeTenantId })
      });
      if (res.ok) {
        await fetchTenantData(activeTenantId);
      }
    } catch (err) {
      console.error("Failed to register purchase:", err);
    }
  };

  // API Call: Delete Client
  const handleDeleteClient = async (id: string) => {
    try {
      const res = await fetch(`/api/clients/${id}?tenantId=${activeTenantId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchTenantData(activeTenantId);
      }
    } catch (err) {
      console.error("Failed to delete client:", err);
    }
  };

  // API Call: Send Message to Gemini IA Advisor
  const handleSendMessageToAdvisor = async (message: string, history: ChatMessage[]) => {
    try {
      const res = await fetch("/api/ai/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenantId,
          message,
          chatHistory: history
        })
      });
      if (res.ok) {
        const data = await res.json();
        return data.reply;
      }
    } catch (err) {
      console.error("Failed to get advisor reply:", err);
    }
    return "Falha de conexão com o servidor analítico.";
  };

  // API Call: Generate Campaign with Gemini
  const handleGenerateCampaign = async (name: string, segment: string, channel: string) => {
    try {
      const res = await fetch("/api/ai/generate-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenantId,
          name,
          segment,
          channel
        })
      });
      if (res.ok) {
        const draft = await res.json();
        await fetchTenantData(activeTenantId);
        return draft;
      }
    } catch (err) {
      console.error("Failed to generate campaign:", err);
    }
    throw new Error("Erro de geração.");
  };

  // API Call: Send/Dispatch Campaign
  const handleSendCampaign = async (id: string) => {
    try {
      const res = await fetch("/api/campaigns/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, tenantId: activeTenantId })
      });
      if (res.ok) {
        await fetchTenantData(activeTenantId);
      }
    } catch (err) {
      console.error("Failed to send campaign:", err);
    }
  };

  // API Call: Generate Social Post with Gemini
  const handleGenerateSocial = async (theme: string, channel: string) => {
    try {
      const res = await fetch("/api/ai/generate-social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenantId,
          theme,
          channel
        })
      });
      if (res.ok) {
        const draft = await res.json();
        await fetchTenantData(activeTenantId);
        return draft;
      }
    } catch (err) {
      console.error("Failed to generate social post:", err);
    }
    throw new Error("Erro de geração de post.");
  };

  // API Call: Publish Social Post
  const handlePublishPost = async (id: string) => {
    try {
      const res = await fetch("/api/social/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, tenantId: activeTenantId })
      });
      if (res.ok) {
        await fetchTenantData(activeTenantId);
      }
    } catch (err) {
      console.error("Failed to publish post:", err);
    }
  };

  // API Call: Recommendations list from Gemini
  const handleFetchRecommendations = async (): Promise<Recommendation[]> => {
    try {
      const res = await fetch("/api/ai/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId: activeTenantId })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.error("Failed to fetch recommendations:", err);
    }
    return [];
  };

  // Onboard new Tenant
  const handleAddTenant = async (name: string, sector: string, plan: string) => {
    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, sector, plan })
      });
      if (res.ok) {
        const newTenant = await res.json();
        await fetchTenants();
        handleSwitchTenant(newTenant.id);
        return newTenant;
      }
    } catch (err) {
      console.error("Failed to create tenant:", err);
    }
    throw new Error("Erro de onboarding de inquilino.");
  };

  // Menus structure
  const menus = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Clientes", icon: Users },
    { name: "Segmentação IA", icon: Sliders },
    { name: "Recomendações", icon: Sparkles },
    { name: "Campanhas", icon: Megaphone },
    { name: "Social Media AI", icon: Share2 },
    { name: "Relatórios", icon: FilePieChart },
    { name: "IA Advisor", icon: MessageSquareCode },
    { name: "Configurações", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-transparent text-slate-100 flex flex-col font-sans" id="applet-viewport">
      
      {/* Super Admin Top Control Ribbon */}
      {activeRole === "SUPER_ADMIN" && (
        <div className="bg-slate-950/80 backdrop-blur-md border-b border-cyan-400/20 px-6 py-2 flex items-center justify-between text-xs text-slate-300 no-print" id="super-admin-ribbon">
          <div className="flex items-center gap-2">
            <ShieldAlert className="text-neon-cyan w-4 h-4 animate-pulse shrink-0" />
            <span className="font-mono font-bold text-neon-cyan uppercase tracking-wider">Modo de Acesso: SUPER ADMIN CONTROL PANEL</span>
            <span className="hidden md:inline text-slate-500">|</span>
            <span className="hidden md:inline font-sans text-slate-400">Total inquilinos na base: <strong className="text-white font-mono">{tenants.length}</strong></span>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-sans">Acessando Tenant:</span>
            <select
              className="bg-slate-950/90 border border-neon-cyan/30 rounded px-2.5 py-1 text-[11px] text-white font-mono font-bold focus:outline-none"
              value={activeTenantId}
              onChange={(e) => handleSwitchTenant(e.target.value)}
              id="ribbon-tenant-switch"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.sector})</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Main Full-stack Workspace Grid */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* SIDEBAR - Navigation Control Panel */}
        <aside className="w-64 bg-slate-950/40 backdrop-blur-lg border-r border-[#1E88E5]/15 flex flex-col justify-between shrink-0 no-print" id="app-sidebar">
          
          {/* Logo & Tenant Info */}
          <div className="p-6 border-b border-primary-dark/15 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-neon-cyan flex items-center justify-center font-display font-black text-white text-lg tracking-tighter shadow-[0_0_15px_rgba(0,229,255,0.4)]">
                PX
              </div>
              <div>
                <h1 className="text-sm font-display font-bold text-white uppercase tracking-tight leading-none">PersonaX</h1>
                <p className="text-[10px] font-mono text-neon-cyan tracking-wider font-semibold uppercase mt-1">Intelligence</p>
              </div>
            </div>

            {/* active Tenant details card */}
            {activeTenant && (
              <div className="p-3 bg-slate-950/50 border border-[#1E88E5]/15 rounded-xl space-y-1">
                <p className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Tenant Conectado</p>
                <p className="text-xs font-semibold text-white truncate font-sans">{activeTenant.name}</p>
                <div className="flex items-center justify-between text-[8px] font-mono text-slate-500 pt-0.5">
                  <span>{activeTenant.sector}</span>
                  <span className="text-neon-cyan bg-cyan-400/10 px-1.5 py-0.5 rounded border border-cyan-400/10">Plano {activeTenant.plan}</span>
                </div>
              </div>
            )}
          </div>

          {/* Menus List */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {menus.map((m) => {
              const Icon = m.icon;
              const isSelected = activeMenu === m.name;
              return (
                <button
                  key={m.name}
                  onClick={() => setActiveMenu(m.name)}
                  className={`w-full px-4 py-2.5 rounded-lg flex items-center gap-3 text-xs font-semibold tracking-wide font-sans transition-all cursor-pointer ${
                    isSelected 
                      ? "bg-[#1E88E5]/15 border-l-4 border-neon-cyan text-white shadow-[0_0_15px_rgba(0,229,255,0.05)]" 
                      : "text-slate-400 hover:text-white hover:bg-slate-900/30"
                  }`}
                  id={`sidebar-menu-${m.name.replace(/\s+/g, '')}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-neon-cyan" : "text-slate-400"}`} />
                  <span className="flex-1 text-left">{m.name}</span>
                  {isSelected && <ChevronRight className="w-3.5 h-3.5 text-neon-cyan animate-pulse" />}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Footer Details (Active user profile indicator) */}
          <div className="p-4 border-t border-primary-dark/15 space-y-3 bg-slate-950/40">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              <p className="text-[10px] font-mono text-slate-400 uppercase">Status: Canal de Dados Seguro</p>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-xs text-white font-bold font-mono">
                {activeRole === "SUPER_ADMIN" ? "SA" : "GE"}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-white truncate leading-none">
                  {activeRole === "SUPER_ADMIN" ? "Super Admin" : "Gestor da Empresa"}
                </p>
                <p className="text-[9px] text-slate-500 font-mono mt-1">Conectado na nuvem</p>
              </div>
              
              <button 
                onClick={handleReload}
                disabled={refreshing}
                className="ml-auto p-1 text-slate-500 hover:text-white transition-colors cursor-pointer"
                title="Sincronizar Dados"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-neon-cyan" : ""}`} />
              </button>
            </div>
          </div>

        </aside>

        {/* WORKSPACE - Content Page Wrapper */}
        <main className="flex-1 bg-transparent p-6 lg:p-8 overflow-y-auto" id="workspace-viewport">
          
          {/* Main loader screen */}
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4" id="workspace-main-loader">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-slate-900 border-t-neon-cyan animate-spin"></div>
                <Sparkle className="absolute inset-0 m-auto text-neon-cyan w-6 h-6 animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white font-display">Carregando ambiente seguro de dados...</p>
                <p className="text-xs text-slate-500 font-mono mt-1">Sincronizando faturamento, RFM e inteligência artificial</p>
              </div>
            </div>
          ) : (
            /* Switch views dynamically */
            <div className="animate-fade-in">
              {activeMenu === "Dashboard" && (
                <DashboardView 
                  clients={clients} 
                  purchases={purchases} 
                  insights={insights}
                  tenantName={activeTenant?.name || "Empresa"} 
                />
              )}

              {activeMenu === "Clientes" && (
                <ClientesView 
                  clients={clients}
                  purchases={purchases}
                  onAddClient={handleAddClient}
                  onRegisterPurchase={handleRegisterPurchase}
                  onDeleteClient={handleDeleteClient}
                />
              )}

              {activeMenu === "Segmentação IA" && (
                <SegmentacaoView />
              )}

              {activeMenu === "Recomendações" && (
                <RecomendacoesView 
                  tenantId={activeTenantId}
                  onFetchRecommendations={handleFetchRecommendations}
                />
              )}

              {activeMenu === "Campanhas" && (
                <CampanhasView 
                  campaigns={campaigns}
                  onGenerateCampaign={handleGenerateCampaign}
                  onSendCampaign={handleSendCampaign}
                />
              )}

              {activeMenu === "Social Media AI" && (
                <SocialMediaView 
                  socialPosts={socialPosts}
                  onGeneratePost={handleGenerateSocial}
                  onPublishPost={handlePublishPost}
                />
              )}

              {activeMenu === "Relatórios" && (
                <RelatoriosView 
                  clients={clients}
                  purchases={purchases}
                  campaigns={campaigns}
                  tenantName={activeTenant?.name || "Empresa"}
                />
              )}

              {activeMenu === "IA Advisor" && (
                <AdvisorView 
                  tenantId={activeTenantId}
                  onSendMessageToAdvisor={handleSendMessageToAdvisor}
                />
              )}

              {activeMenu === "Configurações" && (
                <ConfiguracoesView 
                  tenants={tenants}
                  activeTenantId={activeTenantId}
                  onSwitchTenant={handleSwitchTenant}
                  activeRole={activeRole}
                  onChangeRole={setActiveRole}
                  onAddTenant={handleAddTenant}
                  tenantName={activeTenant?.name || ""}
                  tenantSector={activeTenant?.sector || ""}
                  tenantPlan={activeTenant?.plan || ""}
                />
              )}
            </div>
          )}

        </main>

      </div>

    </div>
  );
}
