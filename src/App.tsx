import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, Users, Sliders, Sparkles, Megaphone, Share2, FilePieChart, 
  MessageSquareCode, Settings, Building, ShieldAlert, Award, Star, RefreshCw, ChevronRight, UserCheck, AlertCircle, Sparkle, LogOut, ShieldCheck
} from "lucide-react";
import { Tenant, Client, Purchase, Campaign, SocialPost, Insight, ChatMessage, Recommendation, UserRole } from "./types";
import { useAuth, supabase } from "./context/AuthContext";

// Import Views
import DashboardView from "./components/DashboardView";
import EmpresasView from "./components/EmpresasView";
import ClientesView from "./components/ClientesView";
import SegmentacaoView from "./components/SegmentacaoView";
import RecomendacoesView from "./components/RecomendacoesView";
import CampanhasView from "./components/CampanhasView";
import SocialMediaView from "./components/SocialMediaView";
import RelatoriosView from "./components/RelatoriosView";
import AdvisorView from "./components/AdvisorView";
import ConfiguracoesView from "./components/ConfiguracoesView";
import LoginView from "./components/LoginView";

export default function App() {
  const { user, loading: authLoading, logout, isSupabaseConfigured } = useAuth();

  // Centralized fetch tool with multi-tenant token transmission
  const apiFetch = async (url: string, options: RequestInit = {}) => {
    const headers = { ...(options.headers as Record<string, string>) };
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        headers["Authorization"] = `Bearer ${data.session.access_token}`;
      }
    }
    return fetch(url, {
      ...options,
      headers
    });
  };

  // Multi-tenant Navigation & States
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string>("company_001");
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

  // Set and lock tenant ID based on user's company_id
  useEffect(() => {
    if (user) {
      if (user.role === "super_admin") {
        if (!activeTenantId || activeTenantId === "null") {
          setActiveTenantId("company_001");
        }
      } else if (user.company_id) {
        setActiveTenantId(user.company_id);
      }
    }
  }, [user]);

  // Fetch Tenants list
  const fetchTenants = async () => {
    try {
      const res = await apiFetch("/api/tenants");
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
    if (!tenantId) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/api/data?tenantId=${tenantId}`);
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

  // On mount or user change
  useEffect(() => {
    if (user) {
      fetchTenants().then(() => {
        // Determine initial tenant
        const targetTenantId = user.role === "super_admin" ? "company_001" : (user.company_id || "company_001");
        setActiveTenantId(targetTenantId);
        fetchTenantData(targetTenantId);
      });
    }
  }, [user]);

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
      const res = await apiFetch("/api/clients", {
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
      const res = await apiFetch("/api/purchases", {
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
      const res = await apiFetch(`/api/clients/${id}?tenantId=${activeTenantId}`, {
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
      const res = await apiFetch("/api/ai/advisor", {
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
      const res = await apiFetch("/api/ai/generate-campaign", {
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
      const res = await apiFetch("/api/campaigns/send", {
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
      const res = await apiFetch("/api/ai/generate-social", {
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
      const res = await apiFetch("/api/social/publish", {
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
      const res = await apiFetch("/api/ai/recommendations", {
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
      const res = await apiFetch("/api/tenants", {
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

  // Base Menus structure
  const menus = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Empresas", icon: Building },
    { name: "Clientes", icon: Users },
    { name: "Segmentação IA", icon: Sliders },
    { name: "Recomendações", icon: Sparkles },
    { name: "Campanhas", icon: Megaphone },
    { name: "Social Media AI", icon: Share2 },
    { name: "Relatórios", icon: FilePieChart },
    { name: "IA Advisor", icon: MessageSquareCode },
    { name: "Configurações", icon: Settings },
  ];

  // RBAC Gating
  const allowedMenus = menus.filter(m => {
    if (!user) return false;
    if (m.name === "Empresas") return user.role === "super_admin";
    if (user.role === "super_admin" || user.role === "manager") return true;
    if (user.role === "marketing") {
      return ["Dashboard", "Campanhas", "Social Media AI", "Relatórios", "Recomendações"].includes(m.name);
    }
    return false;
  });

  // Safe redirect if on an unauthorized page
  useEffect(() => {
    if (user) {
      const isAllowed = allowedMenus.some(m => m.name === activeMenu);
      if (!isAllowed) {
        setActiveMenu("Dashboard");
      }
    }
  }, [user, activeMenu]);

  // Loading Screen for Authentication Validation
  if (authLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0B1020] space-y-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-4 border-slate-900 border-t-neon-cyan animate-spin"></div>
          <Sparkle className="absolute inset-0 m-auto text-neon-cyan w-6 h-6 animate-pulse" />
        </div>
        <p className="text-sm font-semibold text-white font-mono tracking-widest uppercase">Validando credenciais RBAC...</p>
        <p className="text-xs text-slate-500 font-mono">Conectando ao banco isolado PersonaX</p>
      </div>
    );
  }

  // Not Logged In -> Show Futuristic Login View
  if (!user) {
    return <LoginView />;
  }

  return (
    <div className="h-screen max-h-screen bg-transparent text-slate-100 flex flex-col font-sans overflow-hidden" id="applet-viewport">
      
      {/* Super Admin Top Control Ribbon */}
      {user.role === "super_admin" && (
        <div className="bg-slate-950/80 backdrop-blur-md border-b border-cyan-400/20 px-6 py-2 flex items-center justify-between text-xs text-slate-300 no-print animate-fade-in" id="super-admin-ribbon">
          <div className="flex items-center gap-2">
            <ShieldAlert className="text-neon-cyan w-4 h-4 animate-pulse shrink-0" />
            <span className="font-mono font-bold text-neon-cyan uppercase tracking-wider">Modo de Acesso: SUPER ADMIN CONTROL PANEL</span>
            <span className="hidden md:inline text-slate-500">|</span>
            <span className="hidden md:inline font-sans text-slate-400">Total inquilinos na base: <strong className="text-white font-mono">{tenants.length}</strong></span>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-sans">Acessando Conta Cliente:</span>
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
        <aside className="w-64 bg-slate-950/40 backdrop-blur-lg border-r border-[#1E88E5]/15 flex flex-col justify-between shrink-0 no-print animate-fade-in" id="app-sidebar">
          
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
              <div className="p-3 bg-[#121A30]/50 border border-[#1E88E5]/15 rounded-xl space-y-1">
                <p className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Workspace Ativo</p>
                <p className="text-xs font-semibold text-white truncate font-sans">{activeTenant.name}</p>
                <div className="flex items-center justify-between text-[8px] font-mono text-slate-500 pt-0.5">
                  <span>{activeTenant.sector}</span>
                  <span className="text-neon-cyan bg-cyan-400/10 px-1.5 py-0.5 rounded border border-cyan-400/10 font-bold">Plano {activeTenant.plan}</span>
                </div>
              </div>
            )}
          </div>

          {/* Menus List */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {allowedMenus.map((m) => {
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
                  <span className="flex-1 text-left">
                    {m.name === "Dashboard" && user.role === "super_admin" ? "Dashboard Global" : m.name}
                  </span>
                  {isSelected && <ChevronRight className="w-3.5 h-3.5 text-neon-cyan animate-pulse" />}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Footer Details (Active user profile indicator) */}
          <div className="p-4 border-t border-slate-950 bg-[#121A30]/40 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              <p className="text-[10px] font-mono text-slate-400 uppercase tracking-tight">IP Criptografado & Isolado</p>
            </div>
            
            <div className="flex items-center gap-2.5 bg-slate-950/60 p-2.5 rounded-xl border border-slate-900">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-900 to-cyan-900 border border-[#00E5FF]/20 flex items-center justify-center text-xs text-white font-bold font-mono shrink-0 uppercase">
                {user.name ? user.name.slice(0, 2) : "PX"}
              </div>
              <div className="overflow-hidden flex-1">
                <p className="text-[11px] font-semibold text-white truncate leading-none">
                  {user.name}
                </p>
                <span className={`inline-block text-[8px] font-bold font-mono uppercase mt-1 px-1.5 py-0.5 rounded ${
                  user.role === "super_admin" 
                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/10" 
                    : user.role === "manager"
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/10"
                    : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/10"
                }`}>
                  {user.role}
                </span>
              </div>
              
              <button 
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-red-400 transition-colors cursor-pointer rounded-lg hover:bg-slate-900/60"
                title="Sair do Sistema"
                id="sidebar-logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono px-1">
              <span>{isSupabaseConfigured ? "Supabase Real" : "Simulador Local"}</span>
              <button 
                onClick={handleReload}
                disabled={refreshing}
                className="p-1 text-slate-500 hover:text-white transition-colors cursor-pointer"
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
                <p className="text-xs text-slate-500 font-mono mt-1">Garantindo isolamento multi-tenant de banco de dados</p>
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
                  role={user.role}
                />
              )}

              {activeMenu === "Empresas" && user.role === "super_admin" && (
                <EmpresasView 
                  tenants={tenants}
                  onRefresh={handleReload}
                  onSwitchTenant={handleSwitchTenant}
                  activeTenantId={activeTenantId}
                />
              )}

              {activeMenu === "Clientes" && (
                <ClientesView 
                  clients={clients}
                  purchases={purchases}
                  onAddClient={handleAddClient}
                  onRegisterPurchase={handleRegisterPurchase}
                  onDeleteClient={handleDeleteClient}
                  onRefresh={handleReload}
                  activeTenantId={activeTenantId}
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
                  role={user.role}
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
                  activeRole={user.role}
                  onChangeRole={() => {}} // Controlled by logged-in auth state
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
