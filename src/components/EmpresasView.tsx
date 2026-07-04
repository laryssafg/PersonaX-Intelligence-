import React, { useState, useEffect } from "react";
import { 
  Building, Search, Plus, Eye, EyeOff, Save, Trash2, ShieldCheck, ShieldAlert, 
  Settings, Globe, Coins, Shield, User, Sparkles, Check, CheckCircle2, ChevronRight, X, AlertCircle, ToggleLeft, ToggleRight, Loader2, Key
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Tenant, UserRole } from "../types";
import { useAuth } from "../context/AuthContext";

interface EmpresasViewProps {
  tenants: Tenant[];
  onRefresh: () => Promise<void>;
  onSwitchTenant: (id: string) => void;
  activeTenantId: string;
}

export default function EmpresasView({ 
  tenants, 
  onRefresh, 
  onSwitchTenant,
  activeTenantId 
}: EmpresasViewProps) {
  const { registerCompanyUser } = useAuth();
  
  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("all");
  const [selectedPlan, setSelectedPlan] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Loading states
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<{ companyName: string; managerEmail: string; tenantId: string } | null>(null);

  // Form Fields State
  // Section 1: Company Data
  const [companyName, setCompanyName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [sector, setSector] = useState("Moda & Varejo");
  const [plan, setPlan] = useState<"Basic" | "Pro" | "Enterprise">("Pro");
  const [status, setStatus] = useState<"Ativa" | "Inativa" | "Bloqueada">("Ativa");

  // Section 2: Responsible/Manager
  const [managerName, setManagerName] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  const [managerPhone, setManagerPhone] = useState("");
  const [managerPassword, setManagerPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Section 3: AI Config
  const [salesChannel, setSalesChannel] = useState<"Loja Física" | "E-commerce" | "Marketplace" | "Omnichannel">("Omnichannel");
  const [currency, setCurrency] = useState<"BRL" | "USD" | "EUR">("BRL");
  const [timezone, setTimezone] = useState("America/Sao_Paulo");
  const [language, setLanguage] = useState("pt-BR");
  const [aiSensitivity, setAiSensitivity] = useState<"Conservadora" | "Balanceada" | "Agressiva">("Balanceada");
  const [activeModules, setActiveModules] = useState<string[]>([
    "segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"
  ]);

  // Editing State
  const [editingCompany, setEditingCompany] = useState<Tenant | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Generate automatic identifying keys
  const [generatedId, setGeneratedId] = useState("");
  const [generatedTenantId, setGeneratedTenantId] = useState("");

  useEffect(() => {
    if (companyName) {
      // Create a clean slug from the company name
      const clean = companyName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/[^a-z0-9]/g, ""); // alphanumeric only
      
      const suffix = Math.floor(Math.random() * 90) + 10; // stable numeric suffix helper
      const companySuffix = Date.now().toString().slice(-4);
      
      setGeneratedId(`company_${clean}_${companySuffix}`);
      setGeneratedTenantId(`tenant_${clean}_0${suffix}`);
    } else {
      setGeneratedId("");
      setGeneratedTenantId("");
    }
  }, [companyName]);

  // Handle module checkbox toggle
  const toggleModule = (moduleKey: string) => {
    if (activeModules.includes(moduleKey)) {
      setActiveModules(activeModules.filter(m => m !== moduleKey));
    } else {
      setActiveModules([...activeModules, moduleKey]);
    }
  };

  // CNPJ Mask Helper
  const handleCnpjChange = (val: string) => {
    const raw = val.replace(/\D/g, "");
    let masked = raw;
    if (raw.length <= 14) {
      masked = raw
        .replace(/^(\d{2})(\d)/, "$1.$2")
        .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
    }
    setCnpj(masked.slice(0, 18));
  };

  // Phone Mask Helper
  const handlePhoneChange = (val: string) => {
    const raw = val.replace(/\D/g, "");
    let masked = raw;
    if (raw.length <= 11) {
      masked = raw
        .replace(/^(\d{2})(\d)/, "($1) $2")
        .replace(/(\d{5})(\d)/, "$1-$2");
    }
    setManagerPhone(masked.slice(0, 15));
  };

  // Generate random strong password
  const generateStrongPassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let pass = "";
    for (let i = 0; i < 12; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setManagerPassword(pass);
    setShowPassword(true);
  };

  // Handle Form Submission
  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 1: Create Tenant/Company on Backend
      const response = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: generatedId,
          tenant_id: generatedTenantId,
          name: companyName,
          legal_name: legalName,
          cnpj,
          sector,
          plan,
          status,
          sales_channel: salesChannel,
          currency,
          timezone,
          language,
          ai_modules: activeModules,
          ai_sensitivity: aiSensitivity
        })
      });

      if (!response.ok) {
        throw new Error("Falha ao registrar dados da empresa no backend.");
      }

      const createdTenant = await response.json();

      // Step 2: Create Manager User linked to this tenant
      const userRes = await registerCompanyUser(
        managerName,
        managerEmail,
        "manager",
        createdTenant.id,
        managerPassword,
        managerPhone
      );

      if (!userRes.success) {
        throw new Error(userRes.error || "Falha ao registrar conta de gerente.");
      }

      // Success
      setSuccessData({
        companyName,
        managerEmail,
        tenantId: generatedTenantId
      });
      await onRefresh();
    } catch (err: any) {
      alert(`Erro no processo de onboarding: ${err.message || err}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Tenant Status on backend (Ativar / Bloquear / Inativar)
  const handleUpdateStatus = async (tenantId: string, newStatus: "Ativa" | "Inativa" | "Bloqueada") => {
    setLoadingActionId(tenantId);
    try {
      const response = await fetch(`/api/tenants/${tenantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        await onRefresh();
      } else {
        alert("Erro ao atualizar o status da empresa.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingActionId(null);
    }
  };

  // Edit Company Details
  const handleOpenEdit = (company: Tenant) => {
    setEditingCompany(company);
    setCompanyName(company.name);
    setLegalName(company.legal_name || company.name);
    setCnpj(company.cnpj || "");
    setSector(company.sector);
    setPlan(company.plan);
    setStatus(company.status);
    setSalesChannel(company.sales_channel || "Omnichannel");
    setCurrency(company.currency || "BRL");
    setTimezone(company.timezone || "America/Sao_Paulo");
    setLanguage(company.language || "pt-BR");
    setAiSensitivity(company.ai_sensitivity || "Balanceada");
    setActiveModules(company.ai_modules || ["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"]);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/tenants/${editingCompany.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          legal_name: legalName,
          cnpj,
          sector,
          plan,
          status,
          sales_channel: salesChannel,
          currency,
          timezone,
          language,
          ai_modules: activeModules,
          ai_sensitivity: aiSensitivity
        })
      });

      if (response.ok) {
        setIsEditModalOpen(false);
        setEditingCompany(null);
        await onRefresh();
      } else {
        alert("Erro ao salvar alterações da empresa.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form helper
  const resetForm = () => {
    setCompanyName("");
    setLegalName("");
    setCnpj("");
    setSector("Moda & Varejo");
    setPlan("Pro");
    setStatus("Ativa");
    setManagerName("");
    setManagerEmail("");
    setManagerPhone("");
    setManagerPassword("");
    setSalesChannel("Omnichannel");
    setCurrency("BRL");
    setTimezone("America/Sao_Paulo");
    setLanguage("pt-BR");
    setAiSensitivity("Balanceada");
    setActiveModules(["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"]);
    setCurrentStep(1);
    setSuccessData(null);
  };

  // Filter tenants list
  const filteredTenants = tenants.filter(t => {
    const matchesSearch = 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.legal_name && t.legal_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.cnpj && t.cnpj.includes(searchQuery)) ||
      t.tenant_id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSector = selectedSector === "all" || t.sector === selectedSector;
    const matchesPlan = selectedPlan === "all" || t.plan === selectedPlan;
    const matchesStatus = selectedStatus === "all" || t.status === selectedStatus;

    return matchesSearch && matchesSector && matchesPlan && matchesStatus;
  });

  return (
    <div className="space-y-6" id="empresas-container">
      {/* Top Heading */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Building className="text-primary w-6 h-6 animate-pulse" /> Gestão Multi-Tenant de Empresas
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Cadastre novos inquilinos, monitore o isolamento de bases de dados, ative ou bloqueie acessos corporativos em tempo real.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setIsCreateModalOpen(true);
          }}
          className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-primary text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-[0_0_15px_rgba(0,229,255,0.2)] hover:opacity-95 cursor-pointer shrink-0"
          id="btn-add-company"
        >
          <Plus className="w-4 h-4" /> Cadastrar Empresa
        </button>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="companies-kpi">
        <div className="cyber-card p-4 space-y-1">
          <p className="text-[10px] uppercase font-mono text-slate-500">Total de Tenants</p>
          <p className="text-2xl font-bold font-mono text-white">{tenants.length}</p>
        </div>
        <div className="cyber-card p-4 space-y-1">
          <p className="text-[10px] uppercase font-mono text-slate-500">Empresas Ativas</p>
          <p className="text-2xl font-bold font-mono text-emerald-400">
            {tenants.filter(t => t.status === "Ativa").length}
          </p>
        </div>
        <div className="cyber-card p-4 space-y-1">
          <p className="text-[10px] uppercase font-mono text-slate-500">Empresas Bloqueadas</p>
          <p className="text-2xl font-bold font-mono text-rose-400">
            {tenants.filter(t => t.status === "Bloqueada").length}
          </p>
        </div>
        <div className="cyber-card p-4 space-y-1">
          <p className="text-[10px] uppercase font-mono text-slate-500">Módulos de IA Ativos</p>
          <p className="text-2xl font-bold font-mono text-neon-cyan">
            {tenants.reduce((acc, curr) => acc + (curr.ai_modules?.length || 0), 0)}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="cyber-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between" id="companies-filter-bar">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar por nome, razão social, CNPJ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
            id="search-companies-input"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center w-full md:w-auto justify-end">
          {/* Sector */}
          <div className="space-y-1 min-w-[120px]">
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none"
              id="filter-sector"
            >
              <option value="all">Setor: Todos</option>
              <option value="Moda & Varejo">Moda & Varejo</option>
              <option value="Tecnologia & SaaS">Tecnologia & SaaS</option>
              <option value="Alimentos & Bebidas">Alimentos & Bebidas</option>
              <option value="Serviços Médicos">Serviços Médicos</option>
            </select>
          </div>

          {/* Plan */}
          <div className="space-y-1 min-w-[120px]">
            <select
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none"
              id="filter-plan"
            >
              <option value="all">Plano: Todos</option>
              <option value="Basic">Basic</option>
              <option value="Pro">Pro</option>
              <option value="Enterprise">Enterprise</option>
            </select>
          </div>

          {/* Status */}
          <div className="space-y-1 min-w-[120px]">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none"
              id="filter-status"
            >
              <option value="all">Status: Todos</option>
              <option value="Ativa">Ativa</option>
              <option value="Inativa">Inativa</option>
              <option value="Bloqueada">Bloqueada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tenants Table/Grid */}
      <div className="cyber-card overflow-hidden" id="companies-table-container">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E88E5]/15 text-[10px] uppercase font-mono tracking-wider text-slate-400 bg-slate-950/40">
                <th className="px-6 py-4">Empresa / Razão Social</th>
                <th className="px-6 py-4">ID do Tenant</th>
                <th className="px-6 py-4">Setor & Plano</th>
                <th className="px-6 py-4">Ação da IA</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações de Controle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E88E5]/10 text-xs">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 font-sans">
                    Nenhum inquilino correspondente aos filtros foi localizado na base multi-tenant.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((company) => {
                  const isCurrent = activeTenantId === company.id;
                  const modulesCount = company.ai_modules?.length || 0;

                  return (
                    <tr 
                      key={company.id} 
                      className={`hover:bg-slate-900/10 transition-colors ${
                        isCurrent ? "bg-[#1E88E5]/5" : ""
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-900/40 to-cyan-900/40 border border-cyan-400/20 flex items-center justify-center font-bold font-display text-white text-xs">
                            {company.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-white flex items-center gap-1.5">
                              {company.name}
                              {isCurrent && (
                                <span className="text-[9px] bg-cyan-400/10 border border-cyan-400/20 text-neon-cyan px-1.5 py-0.2 rounded font-mono uppercase font-black">
                                  Atual
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate max-w-[200px]" title={company.legal_name}>
                              {company.legal_name || "Sem Razão Social"} • CNPJ: {company.cnpj || "Sem CNPJ"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-[11px] text-slate-300 font-bold bg-slate-950 px-2 py-1 rounded border border-slate-900">
                          {company.tenant_id}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-0.5">
                          <p className="text-slate-300 font-sans">{company.sector}</p>
                          <span className={`inline-block text-[9px] font-mono font-bold uppercase rounded px-1.5 ${
                            company.plan === "Enterprise" 
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/15" 
                              : company.plan === "Pro"
                              ? "bg-cyan-500/10 text-neon-cyan border border-cyan-500/15"
                              : "bg-slate-500/10 text-slate-400 border border-slate-500/15"
                          }`}>
                            Plano {company.plan}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-400 font-mono">
                            Mod: <strong className="text-white font-bold">{modulesCount}</strong>/5 ativos
                          </p>
                          <span className="inline-block text-[9px] font-mono bg-[#121A30] border border-cyan-500/10 text-cyan-400 px-1.5 py-0.5 rounded">
                            {company.ai_sensitivity || "Balanceada"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                          company.status === "Ativa"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : company.status === "Bloqueada"
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}>
                          ● {company.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Fast Switch */}
                          <button
                            onClick={() => onSwitchTenant(company.id)}
                            disabled={isCurrent}
                            className={`p-1.5 rounded transition-all cursor-pointer ${
                              isCurrent 
                                ? "text-slate-600 cursor-not-allowed" 
                                : "text-neon-cyan hover:bg-slate-900 hover:text-white"
                            }`}
                            title="Conectar a este Workspace"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>

                          {/* Quick Toggle Status */}
                          {company.status === "Ativa" ? (
                            <button
                              onClick={() => handleUpdateStatus(company.id, "Bloqueada")}
                              disabled={loadingActionId === company.id}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded transition-all cursor-pointer"
                              title="Bloquear Empresa"
                            >
                              {loadingActionId === company.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ShieldAlert className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <button
                              onClick={() => handleUpdateStatus(company.id, "Ativa")}
                              disabled={loadingActionId === company.id}
                              className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded transition-all cursor-pointer"
                              title="Ativar / Desbloquear"
                            >
                              {loadingActionId === company.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ShieldCheck className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}

                          {/* Edit Details */}
                          <button
                            onClick={() => handleOpenEdit(company)}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded transition-all cursor-pointer"
                            title="Editar Dados e Configurações de IA"
                          >
                            <Settings className="w-3.5 h-3.5" />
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

      {/* MODAL: CREATE TENANT (STEP BY STEP) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 no-print overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#121A30] border border-[#1E88E5]/25 rounded-2xl w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(30,136,229,0.15)] my-8"
              id="create-tenant-modal"
            >
              {/* Modal Header */}
              <div className="bg-slate-950/80 px-6 py-4 border-b border-[#1E88E5]/15 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building className="text-neon-cyan w-5 h-5 animate-pulse" />
                  <h3 className="font-display font-bold text-white text-sm uppercase tracking-wider">
                    Onboarding de Nova Empresa
                  </h3>
                </div>
                {!isSubmitting && !successData && (
                  <button 
                    onClick={() => setIsCreateModalOpen(false)}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Progress Steps Indicator */}
              {!successData && (
                <div className="px-6 py-4 bg-slate-900/40 border-b border-slate-900 flex items-center justify-between text-xs font-semibold font-mono">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex items-center gap-2 flex-1">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center border font-bold ${
                        currentStep === 1 
                          ? "bg-neon-cyan text-slate-950 border-neon-cyan" 
                          : currentStep > 1 
                          ? "bg-emerald-500 text-white border-emerald-500" 
                          : "border-slate-800 text-slate-500"
                      }`}>
                        {currentStep > 1 ? <Check className="w-3.5 h-3.5" /> : "1"}
                      </span>
                      <span className={currentStep === 1 ? "text-white" : "text-slate-500"}>Dados Gerais</span>
                    </div>
                    
                    <div className="h-px bg-slate-800 flex-1 max-w-[40px]"></div>

                    <div className="flex items-center gap-2 flex-1">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center border font-bold ${
                        currentStep === 2 
                          ? "bg-neon-cyan text-slate-950 border-neon-cyan" 
                          : currentStep > 2 
                          ? "bg-emerald-500 text-white border-emerald-500" 
                          : "border-slate-800 text-slate-500"
                      }`}>
                        {currentStep > 2 ? <Check className="w-3.5 h-3.5" /> : "2"}
                      </span>
                      <span className={currentStep === 2 ? "text-white" : "text-slate-500"}>Responsável</span>
                    </div>

                    <div className="h-px bg-slate-800 flex-1 max-w-[40px]"></div>

                    <div className="flex items-center gap-2 flex-1">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center border font-bold ${
                        currentStep === 3 
                          ? "bg-neon-cyan text-slate-950 border-neon-cyan" 
                          : "border-slate-800 text-slate-500"
                      }`}>
                        3
                      </span>
                      <span className={currentStep === 3 ? "text-white" : "text-slate-500"}>IA & Parâmetros</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Form Content */}
              {successData ? (
                // SUCCESS SCREEN
                <div className="p-8 text-center space-y-6" id="creation-success-screen">
                  <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <CheckCircle2 className="w-8 h-8 animate-bounce" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-lg font-bold text-white font-display">Empresa Onboardada com Sucesso!</h4>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                      A empresa **{successData.companyName}** foi inserida com isolamento criptográfico. Seu ID único de tenant gerado é <code className="text-neon-cyan bg-slate-950 px-1.5 py-0.5 rounded font-mono font-bold text-[11px]">{successData.tenantId}</code>.
                    </p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-900/80 text-left max-w-md mx-auto space-y-3 font-mono text-[11px]">
                    <p className="text-slate-400 border-b border-slate-800 pb-2 font-bold uppercase tracking-wider">Acesso de Gerente Gerado:</p>
                    <div className="space-y-1.5">
                      <p><span className="text-slate-500">Usuário:</span> <strong className="text-white">{successData.managerEmail}</strong></p>
                      <p><span className="text-slate-500">Senha Provisória:</span> <strong className="text-neon-cyan">{managerPassword || "password123"}</strong></p>
                      <p><span className="text-slate-500">Privilégio:</span> <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-1 rounded uppercase font-black text-[9px]">manager</span></p>
                    </div>
                  </div>

                  <div className="pt-4 max-w-xs mx-auto">
                    <button
                      onClick={() => setIsCreateModalOpen(false)}
                      className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-primary text-white rounded-lg text-xs font-semibold cursor-pointer shadow-neon-cyan/15 hover:opacity-95"
                    >
                      Concluir Onboarding
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateCompany} className="p-6 space-y-6">
                  {/* STEP 1: COMPANY DATA */}
                  {currentStep === 1 && (
                    <motion.div 
                      initial={{ x: 20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome Fantasia *</label>
                          <input 
                            type="text" 
                            required
                            placeholder="Ex: Renner S.A."
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Razão Social *</label>
                          <input 
                            type="text" 
                            required
                            placeholder="Ex: Lojas Renner S.A."
                            value={legalName}
                            onChange={(e) => setLegalName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-legal-name"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">CNPJ *</label>
                          <input 
                            type="text" 
                            required
                            placeholder="00.000.000/0000-00"
                            value={cnpj}
                            onChange={(e) => handleCnpjChange(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-cnpj"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Setor de Atuação</label>
                          <select
                            value={sector}
                            onChange={(e) => setSector(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-sector"
                          >
                            <option value="Moda & Varejo">Moda & Varejo</option>
                            <option value="Tecnologia & SaaS">Tecnologia & SaaS</option>
                            <option value="Alimentos & Bebidas">Alimentos & Bebidas</option>
                            <option value="Serviços Médicos">Serviços Médicos</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Plano Contratado</label>
                          <select
                            value={plan}
                            onChange={(e) => setPlan(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-plan"
                          >
                            <option value="Basic">Basic</option>
                            <option value="Pro">Pro</option>
                            <option value="Enterprise">Enterprise</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Status Inicial</label>
                          <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-status"
                          >
                            <option value="Ativa">Ativa</option>
                            <option value="Inativa">Inativa</option>
                            <option value="Bloqueada">Bloqueada</option>
                          </select>
                        </div>
                      </div>

                      {/* Read-Only Automatic Identifiers */}
                      {companyName && (
                        <div className="p-4 bg-slate-950 rounded-xl border border-slate-900 space-y-2">
                          <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500">Chaves de Identificação Geradas Automaticamente (LGPD Compliant)</p>
                          <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                            <div>
                              <span className="text-[9px] text-slate-500 block">ID Interno de Tenant:</span>
                              <span className="text-white font-bold text-[11px] truncate block">{generatedId}</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-500 block">tenant_id Amigável:</span>
                              <span className="text-neon-cyan font-bold text-[11px] truncate block">{generatedTenantId}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* STEP 2: RESPONSIBLE/MANAGER */}
                  {currentStep === 2 && (
                    <motion.div 
                      initial={{ x: 20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="space-y-4"
                    >
                      <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg flex items-start gap-2 text-xs text-slate-400 leading-normal mb-2">
                        <AlertCircle className="text-neon-cyan w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
                        <p>
                          **Vínculo do Administrador:** Defina os dados do primeiro usuário com papel **manager** vinculado ao ambiente isolado desta empresa. Ele receberá acesso total à empresa criada.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome Completo *</label>
                          <input 
                            type="text" 
                            required
                            placeholder="Ex: Clara Mendes"
                            value={managerName}
                            onChange={(e) => setManagerName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-manager-name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">E-mail para Login *</label>
                          <input 
                            type="email" 
                            required
                            placeholder="Ex: clara.mendes@empresa.com"
                            value={managerEmail}
                            onChange={(e) => setManagerEmail(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-manager-email"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Telefone de Contato</label>
                          <input 
                            type="text" 
                            placeholder="(11) 99999-9999"
                            value={managerPhone}
                            onChange={(e) => handlePhoneChange(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                            id="modal-input-manager-phone"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Senha Provisória *</label>
                            <button
                              type="button"
                              onClick={generateStrongPassword}
                              className="text-[10px] text-neon-cyan hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 animate-pulse" /> Gerar Forte
                            </button>
                          </div>
                          <div className="relative">
                            <input 
                              type={showPassword ? "text" : "password"} 
                              required
                              placeholder="Mínimo 6 caracteres"
                              value={managerPassword}
                              onChange={(e) => setManagerPassword(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-3 pr-10 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50 font-mono"
                              id="modal-input-manager-password"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-2.5 text-slate-500 hover:text-white cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: AI CONFIGURATION */}
                  {currentStep === 3 && (
                    <motion.div 
                      initial={{ x: 20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Canal de Vendas Principal</label>
                          <select
                            value={salesChannel}
                            onChange={(e) => setSalesChannel(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                            id="modal-input-channel"
                          >
                            <option value="Loja Física">Loja Física</option>
                            <option value="E-commerce">E-commerce</option>
                            <option value="Marketplace">Marketplace</option>
                            <option value="Omnichannel">Omnichannel</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Moeda Principal</label>
                          <select
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                            id="modal-input-currency"
                          >
                            <option value="BRL">BRL (R$)</option>
                            <option value="USD">USD ($)</option>
                            <option value="EUR">EUR (€)</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Fuso Horário</label>
                          <select
                            value={timezone}
                            onChange={(e) => setTimezone(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                            id="modal-input-timezone"
                          >
                            <option value="America/Sao_Paulo">Brasília (GMT-3)</option>
                            <option value="America/New_York">New York (GMT-5)</option>
                            <option value="Europe/London">London (GMT+0)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Sensibilidade dos Modelos IA</label>
                          <div className="grid grid-cols-3 gap-2">
                            {["Conservadora", "Balanceada", "Agressiva"].map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setAiSensitivity(opt as any)}
                                className={`py-1.5 rounded-lg border text-[10px] font-bold font-mono text-center cursor-pointer transition-all ${
                                  aiSensitivity === opt 
                                    ? "bg-[#1E88E5]/15 border-neon-cyan text-white shadow-[0_0_10px_rgba(0,229,255,0.1)]" 
                                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* AI Active Modules Checkboxes */}
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Módulos Cognitivos Habilitados (Enterprise)
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950 p-4 rounded-xl border border-slate-900">
                          {[
                            { key: "segmentacao", label: "Segmentação de Clientes IA" },
                            { key: "recomendacoes", label: "Recomendações Preditivas" },
                            { key: "campanhas", label: "Geração de Campanhas (Gemini)" },
                            { key: "social_media", label: "Geração de Social Media AI" },
                            { key: "advisor", label: "Business AI Advisor (Gemini)" }
                          ].map((mod) => {
                            const isChecked = activeModules.includes(mod.key);
                            return (
                              <label 
                                key={mod.key} 
                                className={`flex items-center gap-2.5 p-2 rounded-lg border cursor-pointer select-none transition-colors ${
                                  isChecked 
                                    ? "bg-[#1E88E5]/10 border-cyan-500/30 text-white" 
                                    : "bg-slate-900/60 border-slate-850 text-slate-500 hover:text-slate-300"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleModule(mod.key)}
                                  className="sr-only"
                                />
                                <span className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                                  isChecked 
                                    ? "bg-neon-cyan border-neon-cyan text-slate-950" 
                                    : "border-slate-700 bg-slate-900"
                                }`}>
                                  {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                </span>
                                <span className="text-[11px] font-medium leading-none">{mod.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Form Footer Buttons */}
                  <div className="bg-slate-950/40 -mx-6 -mb-6 p-4 border-t border-slate-900 flex justify-between gap-3">
                    {currentStep > 1 ? (
                      <button
                        type="button"
                        onClick={() => setCurrentStep(currentStep - 1)}
                        className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                        id="btn-back-step"
                      >
                        Anterior
                      </button>
                    ) : (
                      <div></div>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(false)}
                        className="px-4 py-2 hover:bg-slate-900 text-slate-400 rounded-lg text-xs font-semibold cursor-pointer"
                        id="btn-cancel-modal"
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-primary text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-neon-cyan/15 hover:opacity-95 cursor-pointer"
                        id="btn-next-step"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando...
                          </>
                        ) : currentStep === 3 ? (
                          <>
                            <Save className="w-3.5 h-3.5" /> Criar e Configurar
                          </>
                        ) : (
                          <>
                            Próximo <ChevronRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: EDIT COMPANY */}
      <AnimatePresence>
        {isEditModalOpen && editingCompany && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 no-print overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#121A30] border border-[#1E88E5]/25 rounded-2xl w-full max-w-xl overflow-hidden shadow-[0_0_50px_rgba(30,136,229,0.15)] my-8"
              id="edit-tenant-modal"
            >
              {/* Modal Header */}
              <div className="bg-slate-950/80 px-6 py-4 border-b border-[#1E88E5]/15 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="text-neon-cyan w-5 h-5 animate-pulse" />
                  <h3 className="font-display font-bold text-white text-sm uppercase tracking-wider">
                    Editar Dados & IA: {editingCompany.name}
                  </h3>
                </div>
                <button 
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Edit Form */}
              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome Fantasia *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ex: Renner S.A."
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Razão Social *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ex: Lojas Renner S.A."
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">CNPJ</label>
                    <input 
                      type="text" 
                      placeholder="00.000.000/0000-00"
                      value={cnpj}
                      onChange={(e) => handleCnpjChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Setor de Atuação</label>
                    <select
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="Moda & Varejo">Moda & Varejo</option>
                      <option value="Tecnologia & SaaS">Tecnologia & SaaS</option>
                      <option value="Alimentos & Bebidas">Alimentos & Bebidas</option>
                      <option value="Serviços Médicos">Serviços Médicos</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Plano Contratado</label>
                    <select
                      value={plan}
                      onChange={(e) => setPlan(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="Basic">Basic</option>
                      <option value="Pro">Pro</option>
                      <option value="Enterprise">Enterprise</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="Ativa">Ativa</option>
                      <option value="Inativa">Inativa</option>
                      <option value="Bloqueada">Bloqueada</option>
                    </select>
                  </div>
                </div>

                <div className="p-px bg-[#1E88E5]/15 my-3"></div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Canal de Vendas</label>
                    <select
                      value={salesChannel}
                      onChange={(e) => setSalesChannel(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="Loja Física">Loja Física</option>
                      <option value="E-commerce">E-commerce</option>
                      <option value="Marketplace">Marketplace</option>
                      <option value="Omnichannel">Omnichannel</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Moeda</label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="BRL">BRL (R$)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Sensibilidade IA</label>
                  <select
                    value={aiSensitivity}
                    onChange={(e) => setAiSensitivity(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="Conservadora">Conservadora</option>
                    <option value="Balanceada">Balanceada</option>
                    <option value="Agressiva">Agressiva</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Módulos Cognitivos Habilitados
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950 p-4 rounded-xl border border-slate-900">
                    {[
                      { key: "segmentacao", label: "Segmentação de Clientes IA" },
                      { key: "recomendacoes", label: "Recomendações Preditivas" },
                      { key: "campanhas", label: "Geração de Campanhas (Gemini)" },
                      { key: "social_media", label: "Geração de Social Media AI" },
                      { key: "advisor", label: "Business AI Advisor (Gemini)" }
                    ].map((mod) => {
                      const isChecked = activeModules.includes(mod.key);
                      return (
                        <label 
                          key={mod.key} 
                          className={`flex items-center gap-2 p-1 px-2 rounded cursor-pointer transition-colors ${
                            isChecked ? "text-neon-cyan" : "text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleModule(mod.key)}
                            className="mr-2 rounded border-slate-700 bg-slate-900"
                          />
                          <span className="text-[11px]">{mod.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Form Footer Buttons */}
                <div className="bg-slate-950/40 -mx-6 -mb-6 p-4 border-t border-slate-900 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 hover:bg-slate-900 text-slate-400 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-primary text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-neon-cyan/15 hover:opacity-95 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" /> Salvar Alterações
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
