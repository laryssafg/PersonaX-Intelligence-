import React, { useState } from "react";
import { 
  Settings, Building, ShieldCheck, Key, RefreshCw, Layers, Plus, Save, Users, AlertCircle
} from "lucide-react";
import { Tenant, UserRole } from "../types";

interface ConfiguracoesViewProps {
  tenants: Tenant[];
  activeTenantId: string;
  onSwitchTenant: (id: string) => void;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onAddTenant: (name: string, sector: string, plan: string) => Promise<Tenant>;
  tenantName: string;
  tenantSector: string;
  tenantPlan: string;
}

export default function ConfiguracoesView({ 
  tenants, 
  activeTenantId, 
  onSwitchTenant, 
  activeRole, 
  onChangeRole,
  onAddTenant,
  tenantName,
  tenantSector,
  tenantPlan
}: ConfiguracoesViewProps) {
  // Add new tenant form state
  const [newTenantName, setNewTenantName] = useState("");
  const [newTenantSector, setNewTenantSector] = useState("Varejo Geral");
  const [newTenantPlan, setNewTenantPlan] = useState("Pro");

  const [simulatedAPIKey, setSimulatedAPIKey] = useState("●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●");

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName) return;
    await onAddTenant(newTenantName, newTenantSector, newTenantPlan);
    setNewTenantName("");
    alert(`Empresa "${newTenantName}" onboardada com sucesso! Uma base demonstrativa de clientes foi seedada.`);
  };

  return (
    <div className="space-y-6" id="settings-container">
      {/* Header */}
      <div>
        <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
          <Settings className="text-primary w-6 h-6 animate-pulse" /> Painel Geral de Configuração & Simulação
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Gerencie parâmetros multi-tenant, alterne perfis de simulação (Super Admin vs Gestores) e configure credenciais de API.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Role Simulator Switch */}
        <div className="lg:col-span-6 space-y-6">
          {/* Profile Switcher */}
          <div className="cyber-card p-5 space-y-4 border-neon-cyan/20">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Users className="text-primary w-4 h-4" /> Simulador de Papéis (Perfis de Acesso)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              PersonaX Inteligência possui perfis de acessos distintos. Use os botões abaixo para simular as permissões de cada um:
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onChangeRole("SUPER_ADMIN")}
                className={`p-4 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  activeRole === "SUPER_ADMIN" 
                    ? "bg-primary/10 border-neon-cyan text-white shadow-neon-blue" 
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                }`}
                id="btn-role-super-admin"
              >
                <ShieldCheck className="w-5 h-5 text-neon-cyan" />
                <span className="text-xs font-bold font-sans mt-2">Super Admin</span>
                <span className="text-[9px] opacity-75">Visualiza todos os Tenants, gerencia faturamento global, cria novas empresas.</span>
              </button>

              <button
                onClick={() => onChangeRole("COMPANY_MANAGER")}
                className={`p-4 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  activeRole === "COMPANY_MANAGER" 
                    ? "bg-primary/10 border-neon-cyan text-white shadow-neon-blue" 
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                }`}
                id="btn-role-manager"
              >
                <Building className="w-5 h-5 text-primary" />
                <span className="text-xs font-bold font-sans mt-2">Gestor da Empresa</span>
                <span className="text-[9px] opacity-75">Limitado estritamente aos dados da sua própria empresa ativa (Segurança Isolada).</span>
              </button>
            </div>
          </div>

          {/* Active Tenant Switching (Only for Super Admin, or simulate for convenience) */}
          <div className="cyber-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Layers className="text-neon-cyan w-4 h-4" /> {activeRole === "SUPER_ADMIN" ? "Controle Global de Tenants" : "Empresa Conectada Atualmente"}
            </h3>
            
            {activeRole !== "SUPER_ADMIN" && (
              <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-lg flex items-center gap-3">
                <Building className="text-primary w-5 h-5" />
                <div>
                  <h4 className="text-xs font-bold text-white">{tenantName}</h4>
                  <p className="text-[10px] text-slate-500 font-mono">{tenantSector} • Plano {tenantPlan}</p>
                </div>
                <span className="ml-auto px-2 py-0.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-[9px] font-bold font-mono rounded">ATIVO</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Selecionar Empresa Ativa:</label>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {tenants.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onSwitchTenant(t.id)}
                    className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-all cursor-pointer ${
                      activeTenantId === t.id 
                        ? "bg-slate-950 border-neon-cyan text-white" 
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                    id={`btn-select-tenant-${t.id}`}
                  >
                    <div>
                      <p className="text-xs font-bold">{t.name}</p>
                      <p className="text-[9px] text-slate-500 font-mono mt-0.5">{t.sector} • ID: {t.id}</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      Plano {t.plan}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: API settings and Tenant Onboarding Form (For Super Admin) */}
        <div className="lg:col-span-6 space-y-6">
          {/* New Tenant Onboarding (Super Admin Exclusive or simulated) */}
          {activeRole === "SUPER_ADMIN" ? (
            <form onSubmit={handleCreateTenant} className="cyber-card p-5 space-y-4 border-primary/20">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-2">
                <Plus className="text-neon-cyan w-5 h-5 animate-pulse" />
                <h3 className="font-display font-bold text-white text-sm uppercase">Cadastrar Nova Empresa (Multi-Tenant)</h3>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome Fantasia da Empresa *</label>
                <input 
                  type="text"
                  required
                  placeholder="Ex: CyberModas S.A."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan/50"
                  value={newTenantName}
                  onChange={(e) => setNewTenantName(e.target.value)}
                  id="new-tenant-name"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Setor de Atuação</label>
                  <select
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-cyan/50"
                    value={newTenantSector}
                    onChange={(e) => setNewTenantSector(e.target.value)}
                    id="new-tenant-sector"
                  >
                    <option value="Moda & Varejo">Moda & Varejo</option>
                    <option value="Tecnologia & SaaS">Tecnologia & SaaS</option>
                    <option value="Alimentos & Bebidas">Alimentos & Bebidas</option>
                    <option value="Serviços Médicos">Serviços Médicos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Plano Contratado</label>
                  <select
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-neon-cyan/50"
                    value={newTenantPlan}
                    onChange={(e) => setNewTenantPlan(e.target.value)}
                    id="new-tenant-plan"
                  >
                    <option value="Basic">Basic</option>
                    <option value="Pro">Pro</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg flex items-start gap-2 text-xs text-slate-400 leading-normal">
                <AlertCircle className="text-neon-cyan w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  **Isolamento Garantido:** Cadastrar uma empresa cria um tenant isolado com chaves únicas que impede vazamento ou mistura de dados analíticos no banco de dados.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-gradient-to-r from-cyan-500 to-primary text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-neon-cyan/15 cursor-pointer hover:opacity-95"
                id="btn-submit-tenant"
              >
                <Save className="w-4 h-4" /> Onboardar Empresa
              </button>
            </form>
          ) : (
            <div className="cyber-card p-6 text-center text-slate-500 flex flex-col items-center justify-center border-dashed border-slate-800">
              <ShieldCheck className="w-12 h-12 text-slate-700 mb-4" />
              <h4 className="text-slate-400 font-semibold font-display">Acesso Super Admin Necessário</h4>
              <p className="text-xs text-slate-600 max-w-xs mt-2 leading-relaxed">
                A criação de novas empresas e faturamento global de inquilinos é restrita aos administradores gerais. Ative o simulador de perfil **Super Admin** no painel esquerdo para liberar esse recurso.
              </p>
            </div>
          )}

          {/* Secure Keys Integration Block */}
          <div className="cyber-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Key className="text-primary w-4 h-4" /> Credenciais de Integração IA
            </h3>
            
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Gemini Pro API Key:</span>
                <span className="text-emerald-400">Injetada Automaticamente</span>
              </div>
              <input 
                type="password"
                disabled
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-500 font-mono"
                value={simulatedAPIKey}
              />
              <span className="text-[9px] text-slate-500 leading-normal block">
                Chave injetada nativamente pelo console do **Google AI Studio** para autenticação e consumo de cotas sem expor credenciais ao front-end.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
