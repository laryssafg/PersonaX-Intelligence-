import React, { useState } from "react";
import { motion } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { Sparkles, Mail, Lock, ShieldCheck, Database, Info, Loader2, ArrowRight } from "lucide-react";

export default function LoginView() {
  const { login, isSupabaseConfigured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Por favor, preencha todos os campos.");
      return;
    }
    setSubmitting(true);
    setError(null);

    const res = await login(email, password);
    if (!res.success) {
      setError(res.error || "Falha na autenticação.");
      setSubmitting(false);
    }
  };

  // Pre-fill helper for local testing
  const handleAutoFill = (mail: string, pass: string) => {
    setEmail(mail);
    setPassword(pass);
    setError(null);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0B1020] text-slate-100 relative overflow-hidden p-4 select-none">
      {/* Decorative ambient background glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-[#1E88E5]/20 to-[#00E5FF]/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-[#00E5FF]/10 to-[#1E88E5]/10 blur-[150px] pointer-events-none" />
      
      {/* Mesh grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0e162f_1px,transparent_1px),linear-gradient(to_bottom,#0e162f_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center z-10">
        
        {/* Left Side: Brand Narrative */}
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="lg:col-span-6 space-y-6 text-center lg:text-left p-4 lg:p-0"
        >
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-950/80 to-cyan-950/80 border border-[#00E5FF]/20 text-[11px] font-mono font-bold tracking-wider text-[#00E5FF] uppercase animate-pulse-glow">
            <Sparkles className="w-3.5 h-3.5" />
            PersonaX Intelligence RBAC v2.0
          </div>
          
          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-[#00E5FF] bg-clip-text text-transparent font-display leading-tight">
              Acesso Inteligente & Multi-Tenant
            </h1>
            <p className="text-sm text-slate-400 font-sans max-w-md mx-auto lg:mx-0 leading-relaxed">
              Descubra o poder do marketing analítico integrado com IA. Acesse o workspace seguro da sua empresa com isolamento estrito de dados e Row-Level Security.
            </p>
          </div>

          {/* Quick-Access Seed Accounts (Requested) */}
          <div className="bg-[#121A30]/50 backdrop-blur-md border border-[#1E88E5]/15 rounded-2xl p-4 space-y-3 text-left">
            <div className="flex items-center gap-2 text-xs font-bold text-[#00E5FF] uppercase font-mono tracking-wider">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Inquilinos & Contas de Demonstração
            </div>
            <p className="text-[11px] text-slate-400">Clique em qualquer conta abaixo para preenchimento automático rápido:</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              {/* PersonaX Team */}
              <button 
                type="button"
                onClick={() => handleAutoFill("laryssaferreira@personax.com", "19122002")}
                className="p-2 bg-[#0B1020]/80 hover:bg-[#1E88E5]/10 border border-[#1E88E5]/10 hover:border-[#00E5FF]/30 rounded-lg text-left transition-all space-y-0.5 cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-[#00E5FF] font-semibold">SUPER ADMIN</span>
                  <span className="text-slate-500 font-bold">PersonaX</span>
                </div>
                <div className="text-slate-300 text-[10px] truncate">laryssaferreira@personax.com</div>
              </button>

              {/* Renner Manager */}
              <button 
                type="button"
                onClick={() => handleAutoFill("admin@renner.com", "12345678")}
                className="p-2 bg-[#0B1020]/80 hover:bg-[#1E88E5]/10 border border-[#1E88E5]/10 hover:border-[#00E5FF]/30 rounded-lg text-left transition-all space-y-0.5 cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-cyan-400 font-semibold">MANAGER</span>
                  <span className="text-slate-400 font-bold">Renner</span>
                </div>
                <div className="text-slate-300 text-[10px] truncate">admin@renner.com</div>
              </button>

              {/* Renner Marketing */}
              <button 
                type="button"
                onClick={() => handleAutoFill("marketing@renner.com", "12345678")}
                className="p-2 bg-[#0B1020]/80 hover:bg-[#1E88E5]/10 border border-[#1E88E5]/10 hover:border-[#00E5FF]/30 rounded-lg text-left transition-all space-y-0.5 cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-indigo-400 font-semibold">MARKETING</span>
                  <span className="text-slate-400 font-bold">Renner</span>
                </div>
                <div className="text-slate-300 text-[10px] truncate">marketing@renner.com</div>
              </button>

              {/* Torcida Prime Manager */}
              <button 
                type="button"
                onClick={() => handleAutoFill("admin@torcidaprime.com", "12345678")}
                className="p-2 bg-[#0B1020]/80 hover:bg-[#1E88E5]/10 border border-[#1E88E5]/10 hover:border-[#00E5FF]/30 rounded-lg text-left transition-all space-y-0.5 cursor-pointer"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-cyan-400 font-semibold">MANAGER</span>
                  <span className="text-slate-400 font-bold">Torcida Prime</span>
                </div>
                <div className="text-slate-300 text-[10px] truncate">admin@torcidaprime.com</div>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Right Side: Login Card */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
          className="lg:col-span-6"
        >
          <div className="cyber-card p-8 bg-[#121A30]/80 backdrop-blur-lg border border-[#1E88E5]/30 rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.6)] space-y-6 max-w-md mx-auto relative overflow-hidden" id="login-container-card">
            
            {/* Corner cybernetic accents */}
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#00E5FF]" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#00E5FF]" />

            {/* Title & Branding */}
            <div className="text-center space-y-2">
              <div className="inline-flex w-12 h-12 rounded-xl bg-gradient-to-br from-[#1E88E5] to-[#00E5FF] items-center justify-center font-display font-black text-white text-2xl tracking-tighter shadow-[0_0_20px_rgba(0,229,255,0.4)] mx-auto mb-2">
                PX
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white font-display uppercase">Portal PersonaX Intelligence</h2>
              <p className="text-xs text-slate-400">Insira suas credenciais de segurança para autenticar</p>
            </div>

            {/* Real Connection Status Indicator */}
            <div className="flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg bg-slate-950/50 border border-slate-800 text-[10px] font-mono">
              {isSupabaseConfigured ? (
                <>
                  <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0 animate-pulse" />
                  <span className="text-emerald-400 font-bold">Supabase Auth Ativo (Real)</span>
                </>
              ) : (
                <>
                  <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-cyan-400 font-bold">Simulador Local Ativo</span>
                </>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-red-950/60 border border-red-500/30 rounded-lg text-xs text-red-200 flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 animate-ping" />
                <p className="flex-1 font-sans">{error}</p>
              </motion.div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block">Endereço de E-mail</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0B1020]/90 border border-[#1E88E5]/25 focus:border-[#00E5FF] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#00E5FF]/40 transition-all font-sans"
                    placeholder="exemplo@empresa.com"
                    id="login-email-input"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Código de Segurança</label>
                  <span className="text-[10px] text-[#00E5FF]/60 font-mono hover:text-[#00E5FF] transition-colors cursor-pointer">Esqueceu?</span>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#0B1020]/90 border border-[#1E88E5]/25 focus:border-[#00E5FF] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#00E5FF]/40 transition-all font-sans"
                    placeholder="••••••••"
                    id="login-password-input"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#1E88E5] to-[#00E5FF] text-white hover:text-[#0B1020] font-sans font-bold text-sm tracking-wide transition-all shadow-[0_0_15px_rgba(30,136,229,0.3)] hover:shadow-[0_0_25px_rgba(0,229,255,0.6)] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer border-none mt-2"
                id="login-submit-btn"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Validando Acesso RBAC...
                  </>
                ) : (
                  <>
                    Entrar no Painel Seguro
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            <div className="border-t border-slate-800/80 pt-4 text-center">
              <p className="text-[9px] font-mono text-slate-500">
                Canal criptografado seguro. Monitoramento de auditoria de IP ativo.
              </p>
            </div>

          </div>
        </motion.div>

      </div>
    </div>
  );
}
