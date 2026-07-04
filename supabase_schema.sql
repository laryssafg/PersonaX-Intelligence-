-- ====================================================
-- PersonaX Intelligence - Supabase SQL Schema
-- Refatoração Completa Multi-Tenant de Banco de Dados
-- ====================================================

-- Habilitar a extensão de UUID se não estiver ativa
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Limpar tabelas se já existirem (Opcional - Remova se em produção)
-- DROP TABLE IF EXISTS public.reports CASCADE;
-- DROP TABLE IF EXISTS public.segments CASCADE;
-- DROP TABLE IF EXISTS public.campaigns CASCADE;
-- DROP TABLE IF EXISTS public.purchases CASCADE;
-- DROP TABLE IF EXISTS public.products CASCADE;
-- DROP TABLE IF EXISTS public.customers CASCADE;
-- DROP TABLE IF EXISTS public.users CASCADE;
-- DROP TABLE IF EXISTS public.companies CASCADE;

-- ====================================================
-- 1. TABELA DE COMPANHIAS / EMPRESAS (TENANTS)
-- ====================================================
CREATE TABLE public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR UNIQUE NOT NULL,         -- Ex: "tenant_renner_001"
    name VARCHAR NOT NULL,                     -- Nome Fantasia, Ex: "Renner"
    legal_name VARCHAR,                        -- Razão Social
    cnpj VARCHAR,                              -- CNPJ
    industry VARCHAR NOT NULL,                 -- Setor de Atuação
    plan VARCHAR NOT NULL CHECK (plan IN ('Basic', 'Pro', 'Enterprise')),
    status VARCHAR NOT NULL CHECK (status IN ('Ativa', 'Inativa', 'Bloqueada')),
    timezone VARCHAR DEFAULT 'America/Sao_Paulo' NOT NULL,
    currency VARCHAR DEFAULT 'BRL' CHECK (currency IN ('BRL', 'USD', 'EUR')) NOT NULL,
    sales_channel VARCHAR CHECK (sales_channel IN ('Loja Física', 'E-commerce', 'Marketplace', 'Omnichannel')),
    ai_modules JSONB DEFAULT '[]'::jsonb NOT NULL, -- Módulos IA habilitados
    ai_sensitivity VARCHAR DEFAULT 'Balanceada' CHECK (ai_sensitivity IN ('Conservadora', 'Balanceada', 'Agressiva')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Companies
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 2. TABELA DE PERFIS DE USUÁRIOS
-- ====================================================
CREATE TABLE public.users (
    id UUID PRIMARY KEY,                       -- Vinculado com auth.users(id)
    company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL, -- Null para Super Admin
    name VARCHAR NOT NULL,
    email VARCHAR UNIQUE NOT NULL,
    phone VARCHAR,
    password_hash TEXT,                        -- Guardado para fins informativos ou de auditoria
    role VARCHAR NOT NULL CHECK (role IN ('super_admin', 'manager', 'marketing')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 3. TABELA DE CLIENTES (CUSTOMERS DE CADA EMPRESA)
-- ====================================================
CREATE TABLE public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR NOT NULL,
    email VARCHAR NOT NULL,
    city VARCHAR DEFAULT 'Não informada' NOT NULL,
    score INTEGER DEFAULT 15 NOT NULL CHECK (score BETWEEN 0 AND 150),
    segment VARCHAR NOT NULL CHECK (segment IN ('VIP Elite', 'Loyal Customers', 'Promo Hunters', 'Churn Risk')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Clientes
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 4. TABELA DE PRODUTOS
-- ====================================================
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR NOT NULL,
    category VARCHAR NOT NULL,
    price NUMERIC(12,2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Produtos
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 5. TABELA DE COMPRAS / TRANSAÇÕES (PURCHASES)
-- ====================================================
CREATE TABLE public.purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    purchase_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    value NUMERIC(12,2) DEFAULT 0.00 NOT NULL, -- Valor total da transação
    quantity INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Compras
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 6. TABELA DE CAMPANHAS DE MARKETING
-- ====================================================
CREATE TABLE public.campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    title VARCHAR NOT NULL,
    channel VARCHAR NOT NULL CHECK (channel IN ('email', 'whatsapp', 'push')),
    content TEXT NOT NULL,
    status VARCHAR DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent')) NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Campanhas
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 7. TABELA DE HISTÓRICO DE SEGMENTOS (SEGMENTS)
-- ====================================================
CREATE TABLE public.segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
    score INTEGER NOT NULL,
    segment_name VARCHAR NOT NULL CHECK (segment_name IN ('VIP Elite', 'Loyal Customers', 'Promo Hunters', 'Churn Risk')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Segmentos
ALTER TABLE public.segments ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- 8. TABELA DE RELATÓRIOS (REPORTS)
-- ====================================================
CREATE TABLE public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    report_type VARCHAR NOT NULL,               -- Ex: "Financeiro", "Marketing", "Faturamento"
    data JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS para Relatórios
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;


-- ====================================================
-- FUNÇÕES AUXILIARES PARA SUPABASE RLS
-- ====================================================

-- Função para obter a Role do usuário autenticado atual
CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS VARCHAR AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Função para obter o company_id associado ao usuário autenticado atual
CREATE OR REPLACE FUNCTION public.get_auth_user_company_id()
RETURNS UUID AS $$
  SELECT company_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;


-- ====================================================
-- POLÍTICAS DE SEGURANÇA RLS (ROW LEVEL SECURITY)
-- ====================================================

-- --- POLÍTICAS: COMPANIES ---
CREATE POLICY "Super Admins can manage all companies"
    ON public.companies FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers can view their own company"
    ON public.companies FOR SELECT TO authenticated
    USING (id = public.get_auth_user_company_id());

CREATE POLICY "Managers can update their own company settings"
    ON public.companies FOR UPDATE TO authenticated
    USING (id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');


-- --- POLÍTICAS: USERS ---
CREATE POLICY "Super Admins can manage all user profiles"
    ON public.users FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Users can view other profiles of their own company"
    ON public.users FOR SELECT TO authenticated
    USING (company_id = public.get_auth_user_company_id());

CREATE POLICY "Users can view/update their own profile"
    ON public.users FOR ALL TO authenticated
    USING (id = auth.uid());


-- --- POLÍTICAS: CUSTOMERS (CLIENTES) ---
CREATE POLICY "Super Admins can manage all customers"
    ON public.customers FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers have full access to own company customers"
    ON public.customers FOR ALL TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');

CREATE POLICY "Marketing can view own company customers"
    ON public.customers FOR SELECT TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');


-- --- POLÍTICAS: PRODUCTS ---
CREATE POLICY "Super Admins can manage all products"
    ON public.products FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers have full access to own company products"
    ON public.products FOR ALL TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');

CREATE POLICY "Marketing can view own company products"
    ON public.products FOR SELECT TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');


-- --- POLÍTICAS: PURCHASES (DADOS FINANCEIROS) ---
CREATE POLICY "Super Admins can manage all purchases"
    ON public.purchases FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers have full access to own company purchases"
    ON public.purchases FOR ALL TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');

-- O setor de Marketing NÃO tem nenhuma policy de SELECT, INSERT ou UPDATE habilitada para PURCHASES (Protegendo dados financeiros críticos!).


-- --- POLÍTICAS: CAMPAIGNS (CAMPANHAS) ---
CREATE POLICY "Super Admins can manage all campaigns"
    ON public.campaigns FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers have full access to own company campaigns"
    ON public.campaigns FOR ALL TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');

CREATE POLICY "Marketing can view own company campaigns"
    ON public.campaigns FOR SELECT TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');

CREATE POLICY "Marketing can create own company campaigns"
    ON public.campaigns FOR INSERT TO authenticated
    WITH CHECK (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');

CREATE POLICY "Marketing can update own company campaigns"
    ON public.campaigns FOR UPDATE TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing')
    WITH CHECK (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');


-- --- POLÍTICAS: SEGMENTS (SEGMENTAÇÃO) ---
CREATE POLICY "Super Admins can manage all segments"
    ON public.segments FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers have full access to own company segments"
    ON public.segments FOR ALL TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');

CREATE POLICY "Marketing can view own company segments"
    ON public.segments FOR SELECT TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');


-- --- POLÍTICAS: REPORTS (RELATÓRIOS) ---
CREATE POLICY "Super Admins can manage all reports"
    ON public.reports FOR ALL TO authenticated
    USING (public.get_auth_user_role() = 'super_admin');

CREATE POLICY "Managers have full access to own company reports"
    ON public.reports FOR ALL TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'manager');

CREATE POLICY "Marketing can view own company reports"
    ON public.reports FOR SELECT TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');

CREATE POLICY "Marketing can insert own company reports"
    ON public.reports FOR INSERT TO authenticated
    WITH CHECK (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');

CREATE POLICY "Marketing can update own company reports"
    ON public.reports FOR UPDATE TO authenticated
    USING (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing')
    WITH CHECK (company_id = public.get_auth_user_company_id() AND public.get_auth_user_role() = 'marketing');


-- ====================================================
-- SEED DE DADOS INICIAIS (COMPANHIAS)
-- ====================================================

-- Inserindo UUIDs estáticos para as empresas existentes para consistência de testes/seeds
INSERT INTO public.companies (id, tenant_id, name, legal_name, cnpj, industry, plan, status, timezone, currency, sales_channel, ai_modules, ai_sensitivity)
VALUES
('00000000-0000-0000-0000-000000000001', 'tenant_renner_001', 'Renner', 'Lojas Renner S.A.', '92.754.738/0001-61', 'Moda & Varejo', 'Pro', 'Ativa', 'America/Sao_Paulo', 'BRL', 'Omnichannel', '["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"]'::jsonb, 'Balanceada'),
('00000000-0000-0000-0000-000000000002', 'tenant_torcidaprime_002', 'Torcida Prime', 'Torcida Prime Bebidas Ltda', '18.345.922/0001-44', 'Artigos Esportivos', 'Pro', 'Ativa', 'America/Sao_Paulo', 'BRL', 'E-commerce', '["segmentacao", "recomendacoes", "campanhas", "social_media", "advisor"]'::jsonb, 'Agressiva')
ON CONFLICT (id) DO NOTHING;


-- ====================================================
-- GATILHO (TRIGGER) PARA CRIAÇÃO DE PERFIS AUTOMÁTICA
-- ====================================================
-- Sincroniza auth.users do Supabase com a tabela de perfis public.users.
-- No momento do Sign Up no Supabase Auth, o trigger lê metadados passados no frontend e insere em public.users.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    role_meta VARCHAR;
    company_id_meta UUID;
BEGIN
    -- Capturar role dos metadados ou colocar manager por padrão
    role_meta := COALESCE(NEW.raw_user_meta_data->>'role', 'manager');
    
    -- Capturar company_id dos metadados
    IF NEW.raw_user_meta_data->>'company_id' IS NOT NULL THEN
        company_id_meta := (NEW.raw_user_meta_data->>'company_id')::UUID;
    ELSE
        company_id_meta := NULL;
    END IF;

    -- Inserir perfil público correspondente
    INSERT INTO public.users (id, company_id, name, email, phone, role)
    VALUES (
        NEW.id,
        company_id_meta,
        COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'phone',
        role_meta
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar trigger na tabela auth.users do Supabase
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ====================================================
-- EXEMPLO DE CRIAÇÃO DOS USUÁRIOS SOLICITADOS NO CONTEXTO:
-- ====================================================
-- Você pode executar a função de signup do Supabase no front-end para cada usuário corporativo:
--
-- 1. SUPER ADMIN (laryssaferreira@personax.com)
-- supabase.auth.signUp({
--   email: 'laryssaferreira@personax.com',
--   password: 'SUA_SENHA_SEGURA',
--   options: {
--     data: { name: 'Laryssa Ferreira', role: 'super_admin', company_id: null }
--   }
-- });
--
-- 2. RENNER MANAGER (admin@renner.com)
-- supabase.auth.signUp({
--   email: 'admin@renner.com',
--   password: 'SUA_SENHA_SEGURA',
--   options: {
--     data: { name: 'Renner Admin', role: 'manager', company_id: '00000000-0000-0000-0000-000000000001' }
--   }
-- });
--
-- 3. RENNER MARKETING (marketing@renner.com)
-- supabase.auth.signUp({
--   email: 'marketing@renner.com',
--   password: 'SUA_SENHA_SEGURA',
--   options: {
--     data: { name: 'Renner Marketing', role: 'marketing', company_id: '00000000-0000-0000-0000-000000000001' }
--   }
-- });
--
-- 4. TORCIDA PRIME MANAGER (admin@torcidaprime.com)
-- supabase.auth.signUp({
--   email: 'admin@torcidaprime.com',
--   password: 'SUA_SENHA_SEGURA',
--   options: {
--     data: { name: 'Torcida Prime Admin', role: 'manager', company_id: '00000000-0000-0000-0000-000000000002' }
--   }
-- });
--
-- 5. TORCIDA PRIME MARKETING (marketing@torcidaprime.com)
-- supabase.auth.signUp({
--   email: 'marketing@torcidaprime.com',
--   password: 'SUA_SENHA_SEGURA',
--   options: {
--     data: { name: 'Torcida Prime Marketing', role: 'marketing', company_id: '00000000-0000-0000-0000-000000000002' }
--   }
-- });
