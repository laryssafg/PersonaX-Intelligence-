import React, { useState } from "react";
import { 
  Settings, Building, ShieldCheck, Key, RefreshCw, Layers, Plus, Save, Users, AlertCircle, ShieldAlert, BadgeInfo
} from "lucide-react";
import { Tenant, UserRole } from "../types";
import { useAuth } from "../context/AuthContext";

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
  onAddTenant,
  tenantName,
  tenantSector,
  tenantPlan
}: ConfiguracoesViewProps) {
  const { user, isSupabaseConfigured } = useAuth();
  
  const [simulatedAPIKey, setSimulatedAPIKey] = useState("●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●");

  return (
    <div className="space-y-6" id="settings-container">
      {/* Header */}
      <div>
        <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
          <Settings className="text-primary w-6 h-6 animate-pulse" /> Painel Geral de Configurações & Segurança
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Gerencie parâmetros do ecossistema, visualize seus privilégios RBAC ativos e monitore o isolamento criptográfico do banco de dados.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Security Profile Status */}
        <div className="lg:col-span-6 space-y-6">
          {/* Real RBAC Profile Card */}
          <div className="cyber-card p-5 space-y-4 border-[#1E88E5]/30">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="text-neon-cyan w-4 h-4" /> Perfil de Acesso Ativo (RBAC)
            </h3>
            
            {user && (
              <div className="space-y-3 bg-slate-950/60 p-4 rounded-xl border border-slate-900">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-950 to-cyan-950 border border-neon-cyan/20 flex items-center justify-center text-sm font-mono text-white font-bold">
                    {user.name ? user.name.slice(0, 2).toUpperCase() : "PX"}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{user.name}</h4>
                    <p className="text-xs text-slate-400 font-mono">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800/60">
                    <span className="text-[10px] uppercase font-mono text-slate-500 block mb-1">Nível de Permissão</span>
                    <span className={`font-mono font-bold uppercase ${
                      user.role === "super_admin" ? "text-rose-400" : "text-emerald-400"
                    }`}>
                      {user.role}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800/60">
                    <span className="text-[10px] uppercase font-mono text-slate-500 block mb-1">Status de Conexão</span>
                    <span className="text-neon-cyan font-mono font-bold">
                      {isSupabaseConfigured ? "Supabase Real" : "Simulação Local"}
                    </span>
                  </div>
                </div>

                <div className="pt-2 text-[10.5px] text-slate-500 leading-relaxed">
                  {user.role === "super_admin" ? (
                    <p className="flex items-start gap-1.5">
                      <ShieldAlert className="text-rose-400 w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>Você está logado com privilégios de **Super Admin**. Você tem acesso global para visualizar e chavear entre qualquer inquilino da base.</span>
                    </p>
                  ) : (
                    <p className="flex items-start gap-1.5">
                      <Building className="text-emerald-400 w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>Sua conta está estritamente vinculada à empresa **{tenantName}**. Por motivos de segurança e conformidade, todos os acessos a dados de terceiros estão bloqueados para este terminal.</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Active Tenant Switching (Lock down to Super Admin only) */}
          <div className="cyber-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Layers className="text-[#1E88E5] w-4 h-4" /> 
              {activeRole === "super_admin" ? "Controle Global de Empresas" : "Workspace Conectado Atualmente"}
            </h3>
            
            {activeRole !== "super_admin" ? (
              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
                    <Building className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Workspace Isolado</h4>
                    <p className="text-sm font-semibold text-slate-300 mt-1">{tenantName}</p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">{tenantSector} • Plano {tenantPlan}</p>
                  </div>
                  <span className="ml-auto px-2 py-0.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-[9px] font-bold font-mono rounded">CONECTADO</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-normal bg-slate-950 p-2.5 rounded border border-slate-900">
                  ⚠️ **Isolamento de Tenant:** O chaveamento manual de empresas está bloqueado para seu papel para garantir a conformidade geral da LGPD.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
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
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 font-bold text-neon-cyan">
                        Plano {t.plan}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: API settings and Tenant Onboarding Form (For Super Admin) */}
        <div className="lg:col-span-6 space-y-6">
          {/* Redirect to dedicated 'Empresas' Tab (Super Admin Exclusive) */}
          {activeRole === "super_admin" ? (
            <div className="cyber-card p-5 space-y-4 border-[#1E88E5]/30">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-1">
                <Building className="text-neon-cyan w-5 h-5 animate-pulse" />
                <h3 className="font-display font-bold text-white text-sm uppercase">Painel de Empresas e Tenants</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                O cadastro de empresas foi **migrado** do painel de configurações para uma área exclusiva e completa.
              </p>
              <div className="p-3.5 bg-[#121A30]/80 border border-neon-cyan/20 rounded-xl space-y-2">
                <h4 className="text-[11px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="text-neon-cyan w-4 h-4" /> Nova Aba de Empresas Ativa
                </h4>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Use o menu lateral **"Empresas"** para:
                </p>
                <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-1 pl-1">
                  <li>Visualizar, filtrar e pesquisar empresas</li>
                  <li>Ativar, inativar e bloquear contas de clientes</li>
                  <li>Cadastrar novos tenants com arquitetura multi-tenant isolada</li>
                  <li>Gerenciar gerentes de forma automática</li>
                  <li>Configurar sensibilidade e parâmetros de IA</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="cyber-card p-6 text-center text-slate-500 flex flex-col items-center justify-center border-dashed border-slate-800">
              <ShieldCheck className="w-12 h-12 text-slate-700 mb-4" />
              <h4 className="text-slate-400 font-semibold font-display">Controles de Admin Protegidos</h4>
              <p className="text-xs text-slate-600 max-w-xs mt-2 leading-relaxed font-sans">
                A criação de novas empresas e o faturamento global de inquilinos é restrita aos administradores gerais da PersonaX. Entre em contato com o suporte para escalabilidade ou upgrade de conta.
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
                Chave de API do Gemini gerenciada via credenciais integradas ao canal seguro de microsserviço da plataforma.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
