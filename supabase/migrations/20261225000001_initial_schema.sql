-- =============================================================================
-- IP PROFIT — Fase 2: Migration Inicial da Base de Dados (PostgreSQL / Supabase)
-- Ficheiro: supabase/migrations/20261225000001_initial_schema.sql
--
-- OBJECTIVO:
--   Preparar a estrutura relacional multiempresa completa, preservando
--   integralmente os tipos, cálculos, regras comerciais e planos do IP PROFIT:
--     - START      :  7.000 Kz / 30 dias (rank 1)
--     - BUSINESS   : 12.000 Kz / 30 dias (rank 2)
--     - ENTERPRISE : 15.000 Kz / 30 dias (rank 3)
--
-- SEGURANÇA:
--   - Nenhuma chave secreta ou service_role neste ficheiro.
--   - Nenhuma operação destrutiva (sem DROP TABLE / TRUNCATE / DELETE).
--   - RLS activo em TODAS as tabelas do schema public.
--   - Autorização administrativa verificada exclusivamente no servidor via
--     public.platform_admins + auth.uid() (nunca por e-mail enviado do cliente).
--   - O administrador oficial (ip9481515@gmail.com) só pode ser activado após
--     existir em auth.users com email_confirmed_at preenchido.
--   - Revisão de segurança aplicada:
--       1) FK composta (product_id, company_id) em sale_items com
--          ON DELETE SET NULL (product_id) (requer PostgreSQL 15+ / Supabase).
--       2) Blindagem de company_members (RLS + trigger + índice único de owner
--          activo + RPC transfer_company_ownership) contra elevação de privilégios.
--       3) REVOKE/GRANT explícito em TODAS as funções SECURITY DEFINER e triggers,
--          com guarda de pertença em company_has_operational_access e
--          company_can_use_feature_rank.
--       4) Endurecimento de company_id imutável, companies.owner_user_id e
--          notifications (INSERT/UPDATE).
--   - Revisão final pré-execução aplicada:
--       5) Backfill idempotente de public.profiles para utilizadores já
--          existentes em auth.users (ON CONFLICT (id) DO NOTHING).
--       6) Precisão ampliada para numeric(12,4) em margin_pct e markup_pct.
--       7) admin_reactivate_company bloqueia Pendente/Recusado e expiração NULL;
--          todas as RPCs admin_* validam existência (IF NOT FOUND) e estados.
--       8) Membros comuns ('member') impedidos de operações destrutivas (DELETE)
--          e alterações de catálogo/pedidos/cancelamentos, preservando leitura
--          e operações comerciais essenciais.
--
-- NOTA: Requer revisão antes da execução no Supabase SQL Editor ou via CLI.
-- =============================================================================

BEGIN;

-- Extensão para geração de UUIDs
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1. FUNÇÃO UTILITÁRIA DE AUDITORIA (updated_at)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Impede alteração de company_id após criação em tabelas de domínio empresarial
CREATE OR REPLACE FUNCTION public.prevent_company_id_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.company_id IS DISTINCT FROM OLD.company_id THEN
    RAISE EXCEPTION 'Não é permitido alterar company_id de um registo existente.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_company_id_change() FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 2. CATÁLOGO OFICIAL DE PLANOS (public.plans)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.plans (
  id text PRIMARY KEY CHECK (id IN ('start', 'business', 'enterprise')),
  name text NOT NULL UNIQUE,
  price_kz numeric(14,2) NOT NULL CHECK (price_kz >= 0),
  cycle_days integer NOT NULL CHECK (cycle_days > 0),
  rank integer NOT NULL UNIQUE CHECK (rank > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.plans (id, name, price_kz, cycle_days, rank, is_active)
VALUES
  ('start',      'START',       7000.00, 30, 1, true),
  ('business',   'BUSINESS',   12000.00, 30, 2, true),
  ('enterprise', 'ENTERPRISE', 15000.00, 30, 3, true)
ON CONFLICT (id) DO UPDATE
SET
  name       = EXCLUDED.name,
  price_kz   = EXCLUDED.price_kz,
  cycle_days = EXCLUDED.cycle_days,
  rank       = EXCLUDED.rank,
  is_active  = EXCLUDED.is_active,
  updated_at = now();

-- =============================================================================
-- 3. PERFIS DE UTILIZADORES (public.profiles) — ligados a auth.users
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles (lower(email));

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cria automaticamente apenas o perfil básico no registo (sem admin nem acesso pago)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.phone, '')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Backfill idempotente e seguro para utilizadores já existentes em auth.users
-- antes da execução desta migration (sem duplicar nem sobrescrever perfis).
INSERT INTO public.profiles (id, full_name, email, phone)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data ->> 'full_name', ''),
  COALESCE(u.email, ''),
  COALESCE(u.phone, '')
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 4. ADMINISTRADORES DA PLATAFORMA (public.platform_admins)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_platform_admins_updated_at ON public.platform_admins;
CREATE TRIGGER trg_platform_admins_updated_at
  BEFORE UPDATE ON public.platform_admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Verifica permissão administrativa real no backend via auth.uid()
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    WHERE pa.user_id = auth.uid()
      AND pa.is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;

-- Bootstrap idempotente e seguro do administrador oficial ip9481515@gmail.com.
-- ATENÇÃO: só concede acesso se a conta já existir em auth.users COM e-mail
-- verificado (email_confirmed_at IS NOT NULL). NÃO pode ser chamada por anon/authenticated.
CREATE OR REPLACE FUNCTION public.bootstrap_primary_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid;
  v_email constant text := 'ip9481515@gmail.com';
BEGIN
  SELECT u.id
    INTO v_user_id
  FROM auth.users u
  WHERE lower(u.email) = lower(v_email)
    AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Protege contra conflito silencioso caso o e-mail já esteja associado a outro UUID
  IF EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    WHERE lower(pa.email) = lower(v_email)
      AND pa.user_id <> v_user_id
  ) THEN
    RAISE EXCEPTION 'Já existe outro registo em platform_admins com o e-mail %. Verifique manualmente antes de continuar.', v_email;
  END IF;

  INSERT INTO public.platform_admins (user_id, email, is_active, notes)
  VALUES (v_user_id, v_email, true, 'Administrador oficial IP DIGITAL AO (bootstrap seguro)')
  ON CONFLICT (user_id) DO UPDATE
  SET
    is_active = true,
    updated_at = now();

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_primary_admin() FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 5. EMPRESAS (public.companies) — separadas de utilizador e subscrição
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  trade_name text NOT NULL DEFAULT '',
  tax_id text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  logo_data_url text,
  currency text NOT NULL DEFAULT 'Kz' CHECK (currency IN ('Kz', 'USD', 'EUR', 'BRL')),
  gold_ref_24k_per_gram numeric(14,2) NOT NULL DEFAULT 0 CHECK (gold_ref_24k_per_gram >= 0),
  min_margin_pct numeric(5,2) CHECK (min_margin_pct IS NULL OR (min_margin_pct > 0 AND min_margin_pct <= 99)),
  -- Metas financeiras (FinancialGoals) — todas opcionais (null = não configurada)
  goal_revenue_target numeric(14,2) CHECK (goal_revenue_target IS NULL OR goal_revenue_target >= 0),
  goal_gross_profit_target numeric(14,2) CHECK (goal_gross_profit_target IS NULL OR goal_gross_profit_target >= 0),
  goal_net_profit_target numeric(14,2) CHECK (goal_net_profit_target IS NULL OR goal_net_profit_target >= 0),
  goal_expense_reduction_pct numeric(5,2) CHECK (goal_expense_reduction_pct IS NULL OR (goal_expense_reduction_pct >= 0 AND goal_expense_reduction_pct <= 100)),
  compact_charts boolean NOT NULL DEFAULT false,
  owner_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_companies_owner ON public.companies (owner_user_id);

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 6. MEMBROS DA EMPRESA (public.company_members) — relação N:N utilizador/empresa
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.company_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  job_title text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_company_members_user ON public.company_members (user_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_company_members_company ON public.company_members (company_id) WHERE is_active = true;
-- Garante no máximo um proprietário activo por empresa
CREATE UNIQUE INDEX IF NOT EXISTS idx_company_members_single_active_owner
  ON public.company_members (company_id)
  WHERE role = 'owner' AND is_active = true;

DROP TRIGGER IF EXISTS trg_company_members_updated_at ON public.company_members;
CREATE TRIGGER trg_company_members_updated_at
  BEFORE UPDATE ON public.company_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 7. SUBSCRIÇÕES (public.subscriptions) — isoladas de companies
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  plan_id text NOT NULL DEFAULT 'start' REFERENCES public.plans(id),
  account_status text NOT NULL DEFAULT 'Pendente' CHECK (
    account_status IN ('Pendente', 'Demonstração', 'Activo', 'Expirado', 'Suspenso', 'Recusado')
  ),
  activation_date date,
  expiration_date date,
  demo_duration_days integer CHECK (
    demo_duration_days IS NULL OR (demo_duration_days >= 1 AND demo_duration_days <= 90)
  ),
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    expiration_date IS NULL
    OR activation_date IS NULL
    OR expiration_date >= activation_date
  )
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions (account_status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_expiration ON public.subscriptions (expiration_date);

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 8. FUNÇÕES AUXILIARES DE AUTORIZAÇÃO MULTIEMPRESA (SECURITY DEFINER)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_company_member(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_members cm
    WHERE cm.company_id = p_company_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_company_owner(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_members cm
    WHERE cm.company_id = p_company_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
      AND cm.role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_company_owner_or_admin(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_members cm
    WHERE cm.company_id = p_company_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
      AND cm.role IN ('owner', 'admin')
  );
$$;

-- Valida subscrição operacional garantindo que um utilizador não consulta
-- o estado de outra empresa sem ser membro ou administrador da plataforma.
CREATE OR REPLACE FUNCTION public.company_has_operational_access(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions s
    WHERE s.company_id = p_company_id
      AND (public.is_platform_admin() OR public.is_company_member(p_company_id))
      AND s.account_status IN ('Activo', 'Demonstração')
      AND (s.expiration_date IS NULL OR s.expiration_date >= current_date)
  );
$$;

-- Valida nível do plano garantindo que um utilizador não consulta
-- o plano de outra empresa sem ser membro ou administrador da plataforma.
CREATE OR REPLACE FUNCTION public.company_can_use_feature_rank(p_company_id uuid, p_min_rank integer)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions s
    JOIN public.plans p ON p.id = s.plan_id
    WHERE s.company_id = p_company_id
      AND (public.is_platform_admin() OR public.is_company_member(p_company_id))
      AND s.account_status IN ('Activo', 'Demonstração')
      AND (s.expiration_date IS NULL OR s.expiration_date >= current_date)
      AND p.rank >= p_min_rank
  );
$$;

-- Permissões restritas das funções auxiliares multiempresa
REVOKE ALL ON FUNCTION public.is_company_member(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_company_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_company_owner_or_admin(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.company_has_operational_access(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.company_can_use_feature_rank(uuid, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_company_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_company_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_company_owner_or_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_has_operational_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_can_use_feature_rank(uuid, integer) TO authenticated;

-- Protecção de companies: owner_user_id só muda via admin oficial ou RPC
-- transfer_company_ownership; parâmetros financeiros operacionais exigem
-- subscrição operacional activa/demonstração para não-admins da plataforma.
CREATE OR REPLACE FUNCTION public.guard_companies_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_internal_op boolean := COALESCE(current_setting('ip_profit.internal_owner_op', true), '') = 'on';
  v_is_admin boolean := public.is_platform_admin();
  v_is_client_role boolean := COALESCE(current_setting('role', true), '') IN ('anon', 'authenticated');
BEGIN
  IF v_internal_op OR v_is_admin OR NOT v_is_client_role THEN
    RETURN NEW;
  END IF;

  IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN
    RAISE EXCEPTION 'A propriedade da empresa só pode ser alterada por transferência controlada ou administração da plataforma.';
  END IF;

  IF (
    NEW.gold_ref_24k_per_gram IS DISTINCT FROM OLD.gold_ref_24k_per_gram
    OR NEW.min_margin_pct IS DISTINCT FROM OLD.min_margin_pct
    OR NEW.goal_revenue_target IS DISTINCT FROM OLD.goal_revenue_target
    OR NEW.goal_gross_profit_target IS DISTINCT FROM OLD.goal_gross_profit_target
    OR NEW.goal_net_profit_target IS DISTINCT FROM OLD.goal_net_profit_target
    OR NEW.goal_expense_reduction_pct IS DISTINCT FROM OLD.goal_expense_reduction_pct
  ) AND NOT public.company_has_operational_access(OLD.id) THEN
    RAISE EXCEPTION 'Subscrição não operacional: não é permitido alterar parâmetros financeiros da empresa.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_companies_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_companies_guard_update ON public.companies;
CREATE TRIGGER trg_companies_guard_update
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.guard_companies_update();

-- Protecção de company_members contra auto-elevação, atribuição indevida de
-- owner e alteração cruzada de company_id / user_id.
CREATE OR REPLACE FUNCTION public.guard_company_members()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_internal_op boolean := COALESCE(current_setting('ip_profit.internal_owner_op', true), '') = 'on';
  v_is_admin boolean := public.is_platform_admin();
  v_is_client_role boolean := COALESCE(current_setting('role', true), '') IN ('anon', 'authenticated');
BEGIN
  IF v_internal_op OR v_is_admin OR NOT v_is_client_role THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.user_id = auth.uid() THEN
      RAISE EXCEPTION 'Não é permitido adicionar-se ou elevar os próprios privilégios em company_members.';
    END IF;
    IF NEW.role = 'owner' THEN
      RAISE EXCEPTION 'A atribuição do papel owner só é permitida na criação da empresa, transferência controlada ou administração da plataforma.';
    END IF;
    IF NEW.role = 'admin' AND NOT public.is_company_owner(NEW.company_id) THEN
      RAISE EXCEPTION 'Apenas o proprietário da empresa ou a administração da plataforma pode atribuir o papel admin.';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.company_id IS DISTINCT FROM OLD.company_id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Não é permitido alterar company_id ou user_id de um membro.';
    END IF;
    IF OLD.user_id = auth.uid() THEN
      RAISE EXCEPTION 'Nenhum utilizador pode alterar o próprio papel ou estado de membro.';
    END IF;
    IF OLD.role = 'owner' OR NEW.role = 'owner' THEN
      RAISE EXCEPTION 'A atribuição ou alteração do papel owner exige transferência controlada ou administração da plataforma.';
    END IF;
    IF (OLD.role = 'admin' OR NEW.role = 'admin') AND NOT public.is_company_owner(OLD.company_id) THEN
      RAISE EXCEPTION 'Apenas o proprietário da empresa ou a administração da plataforma pode gerir administradores.';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.user_id = auth.uid() THEN
      RAISE EXCEPTION 'Não é permitido remover o próprio registo de membro por esta via.';
    END IF;
    IF OLD.role = 'owner' THEN
      RAISE EXCEPTION 'Não é permitido remover o proprietário da empresa sem transferir a propriedade.';
    END IF;
    IF OLD.role = 'admin' AND NOT public.is_company_owner(OLD.company_id) THEN
      RAISE EXCEPTION 'Apenas o proprietário da empresa ou a administração da plataforma pode remover administradores.';
    END IF;
    RETURN OLD;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.guard_company_members() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_company_members_guard ON public.company_members;
CREATE TRIGGER trg_company_members_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.company_members
  FOR EACH ROW EXECUTE FUNCTION public.guard_company_members();

-- =============================================================================
-- 9. PEDIDOS DE ACTIVAÇÃO E RENOVAÇÃO (public.activation_requests)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.activation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  requested_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  company_name text NOT NULL CHECK (btrim(company_name) <> ''),
  owner_name text NOT NULL CHECK (btrim(owner_name) <> ''),
  contact text NOT NULL DEFAULT '—',
  requested_plan_id text NOT NULL REFERENCES public.plans(id),
  payment_method text CHECK (
    payment_method IS NULL OR payment_method IN ('multicaixa_express', 'bank_transfer')
  ),
  price_kz numeric(14,2) NOT NULL CHECK (price_kz >= 0),
  cycle_days integer NOT NULL DEFAULT 30 CHECK (cycle_days > 0),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'confirmado', 'recusado')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_activation_requests_company ON public.activation_requests (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activation_requests_status ON public.activation_requests (status, created_at DESC);

-- Impede o cliente de falsificar preço, duração ou estado na submissão do pedido
CREATE OR REPLACE FUNCTION public.enforce_activation_request_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_price numeric(14,2);
  v_days integer;
BEGIN
  SELECT price_kz, cycle_days
    INTO v_price, v_days
  FROM public.plans
  WHERE id = NEW.requested_plan_id;

  IF v_price IS NULL THEN
    RAISE EXCEPTION 'Plano solicitado inválido: %', NEW.requested_plan_id;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.price_kz := v_price;
    NEW.cycle_days := v_days;
    IF NOT public.is_platform_admin() THEN
      NEW.status := 'pendente';
      NEW.resolved_at := NULL;
      NEW.resolved_by := NULL;
      NEW.requested_by := auth.uid();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_activation_request_defaults() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_activation_requests_defaults ON public.activation_requests;
CREATE TRIGGER trg_activation_requests_defaults
  BEFORE INSERT ON public.activation_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_activation_request_defaults();

DROP TRIGGER IF EXISTS trg_activation_requests_immutable_company ON public.activation_requests;
CREATE TRIGGER trg_activation_requests_immutable_company
  BEFORE UPDATE ON public.activation_requests
  FOR EACH ROW EXECUTE FUNCTION public.prevent_company_id_change();

-- =============================================================================
-- 10. CONFIGURAÇÕES COMERCIAIS DA IP DIGITAL AO (public.commercial_settings)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.commercial_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  -- Canal oficial de WhatsApp
  whatsapp_official_number text NOT NULL DEFAULT '',
  whatsapp_active boolean NOT NULL DEFAULT false,
  whatsapp_default_message_template text NOT NULL DEFAULT (
    E'Pedido de activação do IP PROFIT\n'
    'Plano escolhido: {plano}\n'
    'Valor correspondente: {valor}\n'
    'Duração: {duracao} dias\n'
    'Método de pagamento: {metodo}\n'
    'Nome da empresa: {empresa}\n'
    'Nome do responsável: {responsavel}\n\n'
    'Vou anexar manualmente o comprovativo de pagamento nesta conversa.'
  ),
  -- Método 1: Multicaixa Express
  mcx_label text NOT NULL DEFAULT 'Multicaixa Express',
  mcx_phone_number text NOT NULL DEFAULT '',
  mcx_account_holder text NOT NULL DEFAULT '',
  mcx_instructions text NOT NULL DEFAULT '',
  mcx_active boolean NOT NULL DEFAULT false,
  -- Método 2: Transferência bancária
  bank_name text NOT NULL DEFAULT '',
  bank_account_holder text NOT NULL DEFAULT '',
  bank_iban text NOT NULL DEFAULT '',
  bank_account_number text NOT NULL DEFAULT '',
  bank_instructions text NOT NULL DEFAULT '',
  bank_active boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Validação: quando activo, o número de WhatsApp tem de ter entre 9 e 15 dígitos
  CHECK (
    NOT whatsapp_active
    OR length(regexp_replace(whatsapp_official_number, '\D', '', 'g')) BETWEEN 9 AND 15
  )
);

-- Linha única inicial vazia e inactiva (sem número de telefone nem IBAN inventados)
INSERT INTO public.commercial_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_commercial_settings_updated_at ON public.commercial_settings;
CREATE TRIGGER trg_commercial_settings_updated_at
  BEFORE UPDATE ON public.commercial_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 11. PRODUTOS E SERVIÇOS (public.products)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (btrim(name) <> ''),
  sku text,
  category text NOT NULL DEFAULT 'Outros',
  type text NOT NULL CHECK (type IN ('Produto', 'Serviço', 'Ourivesaria')),
  unit_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  sale_price numeric(14,2) NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  notes text,
  created_at date NOT NULL DEFAULT current_date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Permite chave estrangeira composta (product_id, company_id) em sale_items
  UNIQUE (id, company_id)
);

CREATE INDEX IF NOT EXISTS idx_products_company ON public.products (company_id);
CREATE INDEX IF NOT EXISTS idx_products_company_sku ON public.products (company_id, lower(sku)) WHERE sku IS NOT NULL AND btrim(sku) <> '';
CREATE INDEX IF NOT EXISTS idx_products_company_category ON public.products (company_id, category);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_immutable_company ON public.products;
CREATE TRIGGER trg_products_immutable_company
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.prevent_company_id_change();

-- =============================================================================
-- 12. VENDAS (public.sales) E ITENS DE VENDA (public.sale_items)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  code text NOT NULL CHECK (btrim(code) <> ''),
  sale_date date NOT NULL DEFAULT current_date,
  client_name text,
  subtotal numeric(14,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_type text NOT NULL DEFAULT 'fixed' CHECK (discount_type IN ('fixed', 'percent')),
  discount_input numeric(14,4) NOT NULL DEFAULT 0 CHECK (discount_input >= 0),
  discount_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_revenue numeric(14,2) NOT NULL DEFAULT 0 CHECK (total_revenue >= 0),
  total_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  total_quantity numeric(14,4) NOT NULL DEFAULT 0 CHECK (total_quantity >= 0),
  gross_profit numeric(14,2) NOT NULL DEFAULT 0,
  margin_pct numeric(12,4) NOT NULL DEFAULT 0,
  payment_method text NOT NULL CHECK (
    payment_method IN ('Dinheiro', 'Transferência', 'Multicaixa Express', 'Outro')
  ),
  status text NOT NULL CHECK (
    status IN ('Paga', 'Parcialmente paga', 'Pendente', 'Cancelada')
  ),
  amount_received numeric(14,2) NOT NULL DEFAULT 0 CHECK (amount_received >= 0),
  amount_due numeric(14,2) NOT NULL DEFAULT 0 CHECK (amount_due >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  UNIQUE (company_id, code),
  -- Permite chave estrangeira composta em sale_items garantindo isolamento entre empresas
  UNIQUE (id, company_id)
);

CREATE INDEX IF NOT EXISTS idx_sales_company_date ON public.sales (company_id, sale_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_company_status ON public.sales (company_id, status);

DROP TRIGGER IF EXISTS trg_sales_updated_at ON public.sales;
CREATE TRIGGER trg_sales_updated_at
  BEFORE UPDATE ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sales_immutable_company ON public.sales;
CREATE TRIGGER trg_sales_immutable_company
  BEFORE UPDATE ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.prevent_company_id_change();

CREATE TABLE IF NOT EXISTS public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL,
  company_id uuid NOT NULL,
  -- Referência validada por FK composta (product_id, company_id) para garantir
  -- que o produto pertence exactamente à mesma empresa da venda.
  product_id uuid,
  product_name text NOT NULL CHECK (btrim(product_name) <> ''),
  category text NOT NULL DEFAULT 'Outros',
  quantity numeric(14,4) NOT NULL CHECK (quantity > 0),
  registered_unit_price numeric(14,2) NOT NULL CHECK (registered_unit_price >= 0),
  unit_price numeric(14,2) NOT NULL CHECK (unit_price >= 0),
  price_overridden boolean NOT NULL DEFAULT false,
  unit_cost numeric(14,2) NOT NULL CHECK (unit_cost >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_sale_items_sale_company
    FOREIGN KEY (sale_id, company_id)
    REFERENCES public.sales(id, company_id)
    ON DELETE CASCADE,
  -- PostgreSQL 15+ (compatível com Supabase): ao eliminar um produto, apenas
  -- product_id passa a NULL; company_id mantém-se inalterado e preserva o histórico.
  CONSTRAINT fk_sale_items_product_company
    FOREIGN KEY (product_id, company_id)
    REFERENCES public.products(id, company_id)
    MATCH SIMPLE
    ON DELETE SET NULL (product_id)
);

CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON public.sale_items (sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_company ON public.sale_items (product_id, company_id)
  WHERE product_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_sale_items_immutable_company ON public.sale_items;
CREATE TRIGGER trg_sale_items_immutable_company
  BEFORE UPDATE ON public.sale_items
  FOR EACH ROW EXECUTE FUNCTION public.prevent_company_id_change();

-- =============================================================================
-- 13. DESPESAS (public.expenses)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  description text NOT NULL CHECK (btrim(description) <> ''),
  category text NOT NULL DEFAULT 'Outros',
  type text NOT NULL CHECK (type IN ('Directa', 'Operacional')),
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  expense_date date NOT NULL DEFAULT current_date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expenses_company_date ON public.expenses (company_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_company_type ON public.expenses (company_id, type);
CREATE INDEX IF NOT EXISTS idx_expenses_company_category ON public.expenses (company_id, category);

DROP TRIGGER IF EXISTS trg_expenses_immutable_company ON public.expenses;
CREATE TRIGGER trg_expenses_immutable_company
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.prevent_company_id_change();

-- =============================================================================
-- 14. CÁLCULOS FINANCEIROS (public.calculations)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.calculations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  product_name text NOT NULL CHECK (btrim(product_name) <> ''),
  acquisition_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (acquisition_cost >= 0),
  transport_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (transport_cost >= 0),
  packaging_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (packaging_cost >= 0),
  labor_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (labor_cost >= 0),
  other_direct_costs numeric(14,2) NOT NULL DEFAULT 0 CHECK (other_direct_costs >= 0),
  allocated_overhead numeric(14,2) NOT NULL DEFAULT 0 CHECK (allocated_overhead >= 0),
  total_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  sale_price numeric(14,2) NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  gross_profit numeric(14,2) NOT NULL DEFAULT 0,
  margin_pct numeric(12,4) NOT NULL DEFAULT 0,
  markup_pct numeric(12,4) NOT NULL DEFAULT 0,
  multiplier numeric(10,4) NOT NULL DEFAULT 0,
  mode text NOT NULL CHECK (mode IN ('margin', 'price', 'markup')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_calculations_company_created ON public.calculations (company_id, created_at DESC);

-- =============================================================================
-- 15. MODO OURIVESARIA (public.jewelry_records)
--     Unifica JewelrySaleRecord (mode='sale') e JewelryBuyRecord (mode='buy')
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.jewelry_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('sale', 'buy')),
  item_name text NOT NULL CHECK (btrim(item_name) <> ''), -- pieceName ('sale') ou itemName ('buy')
  weight_grams numeric(12,4) NOT NULL CHECK (weight_grams > 0),
  karats numeric(6,2) NOT NULL CHECK (karats > 0 AND karats <= 24),
  karat_label text NOT NULL,
  purity numeric(8,6) NOT NULL CHECK (purity > 0 AND purity <= 1),
  gold_ref_24k numeric(14,2) NOT NULL CHECK (gold_ref_24k >= 0),
  -- Campos exclusivos de avaliação para venda (mode = 'sale')
  metal_value numeric(14,2) CHECK (metal_value IS NULL OR metal_value >= 0),
  stones_cost numeric(14,2) CHECK (stones_cost IS NULL OR stones_cost >= 0),
  labor_cost numeric(14,2) CHECK (labor_cost IS NULL OR labor_cost >= 0),
  other_costs numeric(14,2) CHECK (other_costs IS NULL OR other_costs >= 0),
  total_cost numeric(14,2) CHECK (total_cost IS NULL OR total_cost >= 0),
  sale_price numeric(14,2) CHECK (sale_price IS NULL OR sale_price >= 0),
  estimated_profit numeric(14,2),
  margin_pct numeric(12,4),
  markup_pct numeric(12,4),
  -- Campos exclusivos de compra de ouro usado (mode = 'buy')
  discount_pct numeric(6,2) CHECK (discount_pct IS NULL OR (discount_pct >= 0 AND discount_pct <= 100)),
  estimated_metal_value numeric(14,2) CHECK (estimated_metal_value IS NULL OR estimated_metal_value >= 0),
  max_recommended_purchase numeric(14,2) CHECK (max_recommended_purchase IS NULL OR max_recommended_purchase >= 0),
  proposed_client_value numeric(14,2) CHECK (proposed_client_value IS NULL OR proposed_client_value >= 0),
  estimated_spread numeric(14,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Garante preenchimento coerente conforme o modo
  CHECK (
    (
      mode = 'sale'
      AND metal_value IS NOT NULL
      AND total_cost IS NOT NULL
      AND sale_price IS NOT NULL
      AND estimated_profit IS NOT NULL
      AND margin_pct IS NOT NULL
      AND markup_pct IS NOT NULL
    )
    OR
    (
      mode = 'buy'
      AND discount_pct IS NOT NULL
      AND estimated_metal_value IS NOT NULL
      AND max_recommended_purchase IS NOT NULL
      AND proposed_client_value IS NOT NULL
      AND estimated_spread IS NOT NULL
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_jewelry_records_company_created ON public.jewelry_records (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jewelry_records_company_mode ON public.jewelry_records (company_id, mode);

-- =============================================================================
-- 16. HISTÓRICO DE OPERAÇÕES (public.history_entries)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.history_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (
    type IN (
      'Venda',
      'Produto',
      'Despesa',
      'Cálculo',
      'Ourivesaria (Venda)',
      'Ourivesaria (Compra)',
      'Relatório'
    )
  ),
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  amount numeric(14,2),
  category text,
  entry_date date NOT NULL DEFAULT current_date,
  timestamp timestamptz NOT NULL DEFAULT now(),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_history_entries_company_ts ON public.history_entries (company_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_history_entries_company_type ON public.history_entries (company_id, type);

-- =============================================================================
-- 17. NOTIFICAÇÕES (public.notifications)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  target_section text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (company_id IS NOT NULL OR user_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_notifications_company_created ON public.notifications (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, read) WHERE read = false;

-- Clientes não-admin apenas podem alterar o estado de leitura (read) das notificações
CREATE OR REPLACE FUNCTION public.guard_notifications_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean := public.is_platform_admin();
  v_is_client_role boolean := COALESCE(current_setting('role', true), '') IN ('anon', 'authenticated');
BEGIN
  IF v_is_admin OR NOT v_is_client_role THEN
    RETURN NEW;
  END IF;

  IF (
    NEW.company_id IS DISTINCT FROM OLD.company_id
    OR NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.message IS DISTINCT FROM OLD.message
    OR NEW.target_section IS DISTINCT FROM OLD.target_section
    OR NEW.created_at IS DISTINCT FROM OLD.created_at
  ) THEN
    RAISE EXCEPTION 'Apenas o estado de leitura da notificação pode ser alterado.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_notifications_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notifications_guard_update ON public.notifications;
CREATE TRIGGER trg_notifications_guard_update
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.guard_notifications_update();

-- =============================================================================
-- 18. PEDIDOS DE SUPORTE (public.support_tickets)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (btrim(subject) <> ''),
  category text NOT NULL DEFAULT 'Dúvida de utilização',
  message text NOT NULL CHECK (btrim(message) <> ''),
  status text NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'em_analise', 'resolvido', 'fechado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON public.support_tickets (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_company ON public.support_tickets (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER trg_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 19. FUNÇÕES RPC SEGURAS (ONBOARDING E ADMINISTRAÇÃO)
-- =============================================================================

-- Onboarding seguro: cria empresa + membro owner + subscrição SEMPRE Pendente
CREATE OR REPLACE FUNCTION public.create_company_with_pending_subscription(
  p_name text,
  p_currency text DEFAULT 'Kz',
  p_owner_title text DEFAULT 'Proprietário',
  p_requested_plan_id text DEFAULT 'start',
  p_phone text DEFAULT '',
  p_email text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_company_id uuid;
  v_owner_name text;
  v_price numeric(14,2);
  v_days integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.';
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' THEN
    RAISE EXCEPTION 'O nome da empresa é obrigatório.';
  END IF;

  SELECT price_kz, cycle_days INTO v_price, v_days
  FROM public.plans
  WHERE id = p_requested_plan_id AND is_active = true;

  IF v_price IS NULL THEN
    RAISE EXCEPTION 'Plano inválido: %', p_requested_plan_id;
  END IF;

  SELECT COALESCE(NULLIF(btrim(full_name), ''), email, 'Responsável')
    INTO v_owner_name
  FROM public.profiles
  WHERE id = v_uid;

  INSERT INTO public.companies (name, trade_name, currency, phone, email, owner_user_id)
  VALUES (btrim(p_name), btrim(p_name), p_currency, COALESCE(p_phone, ''), COALESCE(p_email, ''), v_uid)
  RETURNING id INTO v_company_id;

  -- Flag transaccional local para autorizar a atribuição inicial do owner no trigger
  PERFORM set_config('ip_profit.internal_owner_op', 'on', true);
  INSERT INTO public.company_members (company_id, user_id, role, job_title, is_active)
  VALUES (v_company_id, v_uid, 'owner', COALESCE(NULLIF(btrim(p_owner_title), ''), 'Proprietário'), true);
  PERFORM set_config('ip_profit.internal_owner_op', '', true);

  INSERT INTO public.subscriptions (company_id, plan_id, account_status, activation_date, expiration_date)
  VALUES (v_company_id, p_requested_plan_id, 'Pendente', NULL, NULL);

  INSERT INTO public.activation_requests (
    company_id, requested_by, company_name, owner_name, contact,
    requested_plan_id, price_kz, cycle_days, status, notes
  )
  VALUES (
    v_company_id, v_uid, btrim(p_name), COALESCE(v_owner_name, 'Responsável'),
    COALESCE(NULLIF(btrim(p_phone), ''), NULLIF(btrim(p_email), ''), '—'),
    p_requested_plan_id, v_price, v_days, 'pendente', 'Pedido inicial de acesso (novo registo)'
  );

  RETURN v_company_id;
END;
$$;

-- Administração: activar subscrição (exige is_platform_admin())
CREATE OR REPLACE FUNCTION public.admin_activate_subscription(
  p_company_id uuid,
  p_plan_id text,
  p_duration_days integer DEFAULT 30,
  p_request_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(365, COALESCE(p_duration_days, 30)));
  v_request_status text;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id = p_company_id) THEN
    RAISE EXCEPTION 'Empresa não encontrada: %', p_company_id;
  END IF;

  IF p_plan_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.plans WHERE id = p_plan_id AND is_active = true) THEN
    RAISE EXCEPTION 'Plano inválido ou inactivo: %', p_plan_id;
  END IF;

  -- Valida o pedido ANTES de alterar a subscrição
  IF p_request_id IS NOT NULL THEN
    SELECT status
      INTO v_request_status
    FROM public.activation_requests
    WHERE id = p_request_id
      AND company_id = p_company_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pedido de activação % não encontrado para a empresa %.', p_request_id, p_company_id;
    END IF;

    IF v_request_status <> 'pendente' THEN
      RAISE EXCEPTION 'Apenas pedidos pendentes podem ser confirmados (estado actual: %).', v_request_status;
    END IF;
  END IF;

  INSERT INTO public.subscriptions (
    company_id, plan_id, account_status, activation_date, expiration_date, demo_duration_days, updated_by
  )
  VALUES (
    p_company_id, p_plan_id, 'Activo', current_date, current_date + v_days, NULL, auth.uid()
  )
  ON CONFLICT (company_id) DO UPDATE
  SET
    plan_id            = EXCLUDED.plan_id,
    account_status     = 'Activo',
    activation_date    = current_date,
    expiration_date    = current_date + v_days,
    demo_duration_days = NULL,
    updated_by         = auth.uid(),
    updated_at         = now();

  IF p_request_id IS NOT NULL THEN
    UPDATE public.activation_requests
    SET status = 'confirmado', resolved_at = now(), resolved_by = auth.uid()
    WHERE id = p_request_id
      AND company_id = p_company_id
      AND status = 'pendente';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Não foi possível confirmar o pedido de activação: %', p_request_id;
    END IF;
  END IF;
END;
$$;

-- Administração: autorizar demonstração temporária
CREATE OR REPLACE FUNCTION public.admin_grant_demo(
  p_company_id uuid,
  p_plan_id text,
  p_duration_days integer DEFAULT 7
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(90, COALESCE(p_duration_days, 7)));
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id = p_company_id) THEN
    RAISE EXCEPTION 'Empresa não encontrada: %', p_company_id;
  END IF;

  IF p_plan_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.plans WHERE id = p_plan_id AND is_active = true) THEN
    RAISE EXCEPTION 'Plano inválido ou inactivo: %', p_plan_id;
  END IF;

  INSERT INTO public.subscriptions (
    company_id, plan_id, account_status, activation_date, expiration_date, demo_duration_days, updated_by
  )
  VALUES (
    p_company_id, p_plan_id, 'Demonstração', current_date, current_date + v_days, v_days, auth.uid()
  )
  ON CONFLICT (company_id) DO UPDATE
  SET
    plan_id            = EXCLUDED.plan_id,
    account_status     = 'Demonstração',
    activation_date    = current_date,
    expiration_date    = current_date + v_days,
    demo_duration_days = v_days,
    updated_by         = auth.uid(),
    updated_at         = now();
END;
$$;

-- Administração: renovar subscrição (+N dias sobre data de expiração futura ou hoje)
CREATE OR REPLACE FUNCTION public.admin_renew_subscription(
  p_company_id uuid,
  p_days integer DEFAULT 30
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(365, COALESCE(p_days, 30)));
  v_status text;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  SELECT account_status
    INTO v_status
  FROM public.subscriptions
  WHERE company_id = p_company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscrição não encontrada para a empresa: %', p_company_id;
  END IF;

  IF v_status IN ('Pendente', 'Recusado') THEN
    RAISE EXCEPTION 'Não é possível renovar uma subscrição no estado %. Utilize a activação explícita de subscrição.', v_status;
  END IF;

  UPDATE public.subscriptions
  SET
    account_status     = 'Activo',
    activation_date    = COALESCE(activation_date, current_date),
    expiration_date    = GREATEST(COALESCE(expiration_date, current_date), current_date) + v_days,
    demo_duration_days = NULL,
    updated_by         = auth.uid(),
    updated_at         = now()
  WHERE company_id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Falha ao renovar subscrição da empresa: %', p_company_id;
  END IF;
END;
$$;

-- Administração: alterar plano
CREATE OR REPLACE FUNCTION public.admin_change_company_plan(
  p_company_id uuid,
  p_plan_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  IF p_plan_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.plans WHERE id = p_plan_id AND is_active = true) THEN
    RAISE EXCEPTION 'Plano inválido ou inactivo: %', p_plan_id;
  END IF;

  UPDATE public.subscriptions
  SET plan_id = p_plan_id, updated_by = auth.uid(), updated_at = now()
  WHERE company_id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscrição não encontrada para a empresa: %', p_company_id;
  END IF;
END;
$$;

-- Administração: suspender empresa
CREATE OR REPLACE FUNCTION public.admin_suspend_company(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  SELECT account_status
    INTO v_status
  FROM public.subscriptions
  WHERE company_id = p_company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscrição não encontrada para a empresa: %', p_company_id;
  END IF;

  IF v_status = 'Suspenso' THEN
    RAISE EXCEPTION 'A subscrição da empresa já se encontra suspensa.';
  END IF;

  IF v_status = 'Recusado' THEN
    RAISE EXCEPTION 'Não é possível suspender uma empresa com acesso recusado.';
  END IF;

  UPDATE public.subscriptions
  SET account_status = 'Suspenso', updated_by = auth.uid(), updated_at = now()
  WHERE company_id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Falha ao suspender subscrição da empresa: %', p_company_id;
  END IF;
END;
$$;

-- Administração: reactivar empresa impedindo activação de Pendente/Recusado ou sem expiração válida
CREATE OR REPLACE FUNCTION public.admin_reactivate_company(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
  v_expiration_date date;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  SELECT account_status, expiration_date
    INTO v_status, v_expiration_date
  FROM public.subscriptions
  WHERE company_id = p_company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscrição não encontrada para a empresa: %', p_company_id;
  END IF;

  IF v_status IN ('Pendente', 'Recusado') THEN
    RAISE EXCEPTION 'Não é possível reactivar uma empresa no estado %. Utilize a activação de subscrição ou autorização de demonstração.', v_status;
  END IF;

  IF v_status IN ('Activo', 'Demonstração') THEN
    RAISE EXCEPTION 'A empresa já se encontra no estado operacional: %.', v_status;
  END IF;

  IF v_expiration_date IS NULL THEN
    RAISE EXCEPTION 'Não é possível reactivar uma subscrição sem data de expiração definida. Utilize a activação ou renovação de subscrição.';
  END IF;

  IF v_status = 'Expirado' AND v_expiration_date < current_date THEN
    RAISE EXCEPTION 'A subscrição expirou em %. Utilize a renovação de subscrição para prolongar a validade.', v_expiration_date;
  END IF;

  UPDATE public.subscriptions
  SET
    account_status = CASE
      WHEN v_expiration_date < current_date THEN 'Expirado'
      ELSE 'Activo'
    END,
    updated_by = auth.uid(),
    updated_at = now()
  WHERE company_id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Falha ao reactivar subscrição da empresa: %', p_company_id;
  END IF;
END;
$$;

-- Administração: recusar acesso da empresa
CREATE OR REPLACE FUNCTION public.admin_reject_access(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'Identificador da empresa obrigatório.';
  END IF;

  SELECT account_status
    INTO v_status
  FROM public.subscriptions
  WHERE company_id = p_company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscrição não encontrada para a empresa: %', p_company_id;
  END IF;

  IF v_status = 'Recusado' THEN
    RAISE EXCEPTION 'O acesso desta empresa já se encontra recusado.';
  END IF;

  UPDATE public.subscriptions
  SET
    account_status     = 'Recusado',
    expiration_date    = NULL,
    demo_duration_days = NULL,
    updated_by         = auth.uid(),
    updated_at         = now()
  WHERE company_id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Falha ao recusar acesso da empresa: %', p_company_id;
  END IF;
END;
$$;

-- Administração: recusar pedido de activação
CREATE OR REPLACE FUNCTION public.admin_reject_activation_request(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: permissão administrativa obrigatória.';
  END IF;

  IF p_request_id IS NULL THEN
    RAISE EXCEPTION 'Identificador do pedido obrigatório.';
  END IF;

  SELECT status
    INTO v_status
  FROM public.activation_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido de activação não encontrado: %', p_request_id;
  END IF;

  IF v_status <> 'pendente' THEN
    RAISE EXCEPTION 'Apenas pedidos pendentes podem ser recusados (estado actual: %).', v_status;
  END IF;

  UPDATE public.activation_requests
  SET status = 'recusado', resolved_at = now(), resolved_by = auth.uid()
  WHERE id = p_request_id
    AND status = 'pendente';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Falha ao recusar o pedido de activação: %', p_request_id;
  END IF;
END;
$$;

-- Transferência controlada e atómica da propriedade (owner) da empresa.
-- Exige proprietário actual (com subscrição operacional) ou admin da plataforma.
CREATE OR REPLACE FUNCTION public.transfer_company_ownership(
  p_company_id uuid,
  p_new_owner_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean := public.is_platform_admin();
  v_is_owner boolean := public.is_company_owner(p_company_id);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.';
  END IF;

  IF p_company_id IS NULL OR p_new_owner_user_id IS NULL THEN
    RAISE EXCEPTION 'Empresa e novo proprietário são obrigatórios.';
  END IF;

  IF NOT (v_is_admin OR v_is_owner) THEN
    RAISE EXCEPTION 'Acesso negado: apenas o proprietário actual ou o administrador da plataforma pode transferir a propriedade.';
  END IF;

  IF NOT v_is_admin AND NOT public.company_has_operational_access(p_company_id) THEN
    RAISE EXCEPTION 'Subscrição não operacional: não é possível transferir a propriedade neste estado.';
  END IF;

  PERFORM 1
  FROM public.companies
  WHERE id = p_company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa não encontrada: %', p_company_id;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_new_owner_user_id) THEN
    RAISE EXCEPTION 'Perfil do novo proprietário não encontrado.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.company_members
    WHERE company_id = p_company_id
      AND user_id = p_new_owner_user_id
      AND role = 'owner'
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'O utilizador seleccionado já é o proprietário activo desta empresa.';
  END IF;

  IF NOT v_is_admin AND NOT EXISTS (
    SELECT 1
    FROM public.company_members
    WHERE company_id = p_company_id
      AND user_id = p_new_owner_user_id
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'O novo proprietário tem de ser um membro activo da empresa.';
  END IF;

  PERFORM set_config('ip_profit.internal_owner_op', 'on', true);

  -- Rebaixa o(s) proprietário(s) anterior(es) a admin antes de promover o novo owner
  UPDATE public.company_members
  SET role = 'admin', updated_at = now()
  WHERE company_id = p_company_id
    AND role = 'owner';

  INSERT INTO public.company_members (company_id, user_id, role, job_title, is_active)
  VALUES (p_company_id, p_new_owner_user_id, 'owner', 'Proprietário', true)
  ON CONFLICT (company_id, user_id) DO UPDATE
  SET
    role       = 'owner',
    is_active  = true,
    updated_at = now();

  UPDATE public.companies
  SET owner_user_id = p_new_owner_user_id, updated_at = now()
  WHERE id = p_company_id;

  PERFORM set_config('ip_profit.internal_owner_op', '', true);
END;
$$;

-- Permissões de execução das RPCs
REVOKE ALL ON FUNCTION public.create_company_with_pending_subscription(text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_company_with_pending_subscription(text, text, text, text, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.transfer_company_ownership(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_company_ownership(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_activate_subscription(uuid, text, integer, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_grant_demo(uuid, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_renew_subscription(uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_change_company_plan(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_suspend_company(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_reactivate_company(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_reject_access(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_reject_activation_request(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_activate_subscription(uuid, text, integer, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_grant_demo(uuid, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_renew_subscription(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_change_company_plan(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_suspend_company(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reactivate_company(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reject_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reject_activation_request(uuid) TO authenticated;

-- =============================================================================
-- 20. ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS
-- =============================================================================

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jewelry_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.history_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- plans (leitura pública autenticada; escrita só admin)
DROP POLICY IF EXISTS plans_select ON public.plans;
CREATE POLICY plans_select ON public.plans FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS plans_admin_write ON public.plans;
CREATE POLICY plans_admin_write ON public.plans FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- profiles (utilizador lê/edita apenas o próprio perfil; admin lê todos)
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_platform_admin());
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- platform_admins (nenhuma escrita por anon/authenticated)
DROP POLICY IF EXISTS platform_admins_select ON public.platform_admins;
CREATE POLICY platform_admins_select ON public.platform_admins FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin());
REVOKE INSERT, UPDATE, DELETE ON public.platform_admins FROM anon, authenticated;

-- companies (membro lê; owner/admin da empresa edita dados cadastrais; INSERT via RPC)
DROP POLICY IF EXISTS companies_select ON public.companies;
CREATE POLICY companies_select ON public.companies FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(id));
DROP POLICY IF EXISTS companies_update ON public.companies;
CREATE POLICY companies_update ON public.companies FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR public.is_company_owner_or_admin(id))
  WITH CHECK (public.is_platform_admin() OR public.is_company_owner_or_admin(id));
DROP POLICY IF EXISTS companies_admin_insert ON public.companies;
CREATE POLICY companies_admin_insert ON public.companies FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
DROP POLICY IF EXISTS companies_admin_delete ON public.companies;
CREATE POLICY companies_admin_delete ON public.companies FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- company_members (hierarquia estrita: platform_admin > owner > admin > member)
--   - Membro comum: apenas leitura (nunca gere membros).
--   - Admin da empresa (conta operacional): adiciona/edita/remove apenas 'member'.
--   - Owner da empresa (conta operacional): adiciona/edita/remove 'admin' e 'member'.
--   - Ninguém pode alterar os próprios privilégios nem atribuir/remover 'owner'
--     directamente (use RPC transfer_company_ownership).
--   - Admin oficial da plataforma mantém controlo administrativo total.
DROP POLICY IF EXISTS company_members_select ON public.company_members;
CREATE POLICY company_members_select ON public.company_members FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR user_id = auth.uid() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS company_members_insert ON public.company_members;
CREATE POLICY company_members_insert ON public.company_members FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      user_id <> auth.uid()
      AND public.company_has_operational_access(company_id)
      AND (
        (public.is_company_owner(company_id) AND role IN ('admin', 'member'))
        OR (public.is_company_owner_or_admin(company_id) AND role = 'member')
      )
    )
  );
DROP POLICY IF EXISTS company_members_update ON public.company_members;
CREATE POLICY company_members_update ON public.company_members FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (
      user_id <> auth.uid()
      AND public.company_has_operational_access(company_id)
      AND (
        (public.is_company_owner(company_id) AND role IN ('admin', 'member'))
        OR (public.is_company_owner_or_admin(company_id) AND role = 'member')
      )
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (
      user_id <> auth.uid()
      AND public.company_has_operational_access(company_id)
      AND (
        (public.is_company_owner(company_id) AND role IN ('admin', 'member'))
        OR (public.is_company_owner_or_admin(company_id) AND role = 'member')
      )
    )
  );
DROP POLICY IF EXISTS company_members_delete ON public.company_members;
CREATE POLICY company_members_delete ON public.company_members FOR DELETE TO authenticated
  USING (
    public.is_platform_admin()
    OR (
      user_id <> auth.uid()
      AND public.company_has_operational_access(company_id)
      AND (
        (public.is_company_owner(company_id) AND role IN ('admin', 'member'))
        OR (public.is_company_owner_or_admin(company_id) AND role = 'member')
      )
    )
  );

-- subscriptions (cliente apenas consulta; NENHUMA escrita directa permitida ao cliente)
DROP POLICY IF EXISTS subscriptions_select ON public.subscriptions;
CREATE POLICY subscriptions_select ON public.subscriptions FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS subscriptions_admin_write ON public.subscriptions;
CREATE POLICY subscriptions_admin_write ON public.subscriptions FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- activation_requests (membros lêem os da empresa; apenas owner/admin cria 'pendente'; admin oficial resolve)
DROP POLICY IF EXISTS activation_requests_select ON public.activation_requests;
CREATE POLICY activation_requests_select ON public.activation_requests FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS activation_requests_insert ON public.activation_requests;
CREATE POLICY activation_requests_insert ON public.activation_requests FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_company_owner_or_admin(company_id)
      AND status = 'pendente'
      AND resolved_at IS NULL
      AND resolved_by IS NULL
    )
  );
DROP POLICY IF EXISTS activation_requests_admin_update ON public.activation_requests;
CREATE POLICY activation_requests_admin_update ON public.activation_requests FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
DROP POLICY IF EXISTS activation_requests_admin_delete ON public.activation_requests;
CREATE POLICY activation_requests_admin_delete ON public.activation_requests FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- commercial_settings (autenticados lêem; apenas admin oficial altera)
DROP POLICY IF EXISTS commercial_settings_select ON public.commercial_settings;
CREATE POLICY commercial_settings_select ON public.commercial_settings FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS commercial_settings_admin_write ON public.commercial_settings;
CREATE POLICY commercial_settings_admin_write ON public.commercial_settings FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- products (membro comum apenas consulta; owner/admin gere catálogo com subscrição operacional)
DROP POLICY IF EXISTS products_select ON public.products;
CREATE POLICY products_select ON public.products FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS products_insert ON public.products;
CREATE POLICY products_insert ON public.products FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id))
  );
DROP POLICY IF EXISTS products_update ON public.products;
CREATE POLICY products_update ON public.products FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)))
  WITH CHECK (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS products_delete ON public.products;
CREATE POLICY products_delete ON public.products FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));

-- sales (membro comum lê e regista vendas; apenas owner/admin edita/cancela/elimina)
DROP POLICY IF EXISTS sales_select ON public.sales;
CREATE POLICY sales_select ON public.sales FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS sales_insert ON public.sales;
CREATE POLICY sales_insert ON public.sales FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR (public.is_company_member(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS sales_update ON public.sales;
CREATE POLICY sales_update ON public.sales FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)))
  WITH CHECK (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS sales_delete ON public.sales;
CREATE POLICY sales_delete ON public.sales FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));

-- sale_items (membro comum lê e adiciona itens em vendas; apenas owner/admin edita/elimina)
DROP POLICY IF EXISTS sale_items_select ON public.sale_items;
CREATE POLICY sale_items_select ON public.sale_items FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS sale_items_insert ON public.sale_items;
CREATE POLICY sale_items_insert ON public.sale_items FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR (public.is_company_member(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS sale_items_update ON public.sale_items;
CREATE POLICY sale_items_update ON public.sale_items FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)))
  WITH CHECK (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS sale_items_delete ON public.sale_items;
CREATE POLICY sale_items_delete ON public.sale_items FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));

-- expenses (membro comum lê e regista despesas; apenas owner/admin edita/elimina)
DROP POLICY IF EXISTS expenses_select ON public.expenses;
CREATE POLICY expenses_select ON public.expenses FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS expenses_insert ON public.expenses;
CREATE POLICY expenses_insert ON public.expenses FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR (public.is_company_member(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS expenses_update ON public.expenses;
CREATE POLICY expenses_update ON public.expenses FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)))
  WITH CHECK (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS expenses_delete ON public.expenses;
CREATE POLICY expenses_delete ON public.expenses FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));

-- calculations (membro comum lê e cria simulações; apenas owner/admin elimina)
DROP POLICY IF EXISTS calculations_select ON public.calculations;
CREATE POLICY calculations_select ON public.calculations FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS calculations_insert ON public.calculations;
CREATE POLICY calculations_insert ON public.calculations FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR (public.is_company_member(company_id) AND public.company_has_operational_access(company_id)));
DROP POLICY IF EXISTS calculations_delete ON public.calculations;
CREATE POLICY calculations_delete ON public.calculations FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));

-- jewelry_records (escrita exige plano ENTERPRISE — rank 3 — e acesso operacional; apenas owner/admin elimina)
DROP POLICY IF EXISTS jewelry_records_select ON public.jewelry_records;
CREATE POLICY jewelry_records_select ON public.jewelry_records FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS jewelry_records_insert ON public.jewelry_records;
CREATE POLICY jewelry_records_insert ON public.jewelry_records FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (public.is_company_member(company_id) AND public.company_can_use_feature_rank(company_id, 3))
  );
DROP POLICY IF EXISTS jewelry_records_delete ON public.jewelry_records;
CREATE POLICY jewelry_records_delete ON public.jewelry_records FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR (public.is_company_owner_or_admin(company_id) AND public.company_has_operational_access(company_id)));

-- history_entries
DROP POLICY IF EXISTS history_entries_select ON public.history_entries;
CREATE POLICY history_entries_select ON public.history_entries FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_company_member(company_id));
DROP POLICY IF EXISTS history_entries_insert ON public.history_entries;
CREATE POLICY history_entries_insert ON public.history_entries FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR (public.is_company_member(company_id) AND public.company_has_operational_access(company_id)));

-- notifications (sem injecção cruzada; trigger restringe UPDATE de clientes a 'read')
DROP POLICY IF EXISTS notifications_select ON public.notifications;
CREATE POLICY notifications_select ON public.notifications FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR (company_id IS NULL AND user_id = auth.uid())
    OR (
      company_id IS NOT NULL
      AND public.is_company_member(company_id)
      AND (user_id IS NULL OR user_id = auth.uid())
    )
  );
DROP POLICY IF EXISTS notifications_update ON public.notifications;
CREATE POLICY notifications_update ON public.notifications FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (company_id IS NULL AND user_id = auth.uid())
    OR (
      company_id IS NOT NULL
      AND public.is_company_member(company_id)
      AND (user_id IS NULL OR user_id = auth.uid())
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (company_id IS NULL AND user_id = auth.uid())
    OR (
      company_id IS NOT NULL
      AND public.is_company_member(company_id)
      AND (user_id IS NULL OR user_id = auth.uid())
    )
  );
DROP POLICY IF EXISTS notifications_insert ON public.notifications;
CREATE POLICY notifications_insert ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (company_id IS NULL AND user_id = auth.uid())
    OR (
      company_id IS NOT NULL
      AND public.is_company_member(company_id)
      AND public.company_has_operational_access(company_id)
      AND (user_id IS NULL OR user_id = auth.uid())
    )
  );

-- support_tickets
DROP POLICY IF EXISTS support_tickets_select ON public.support_tickets;
CREATE POLICY support_tickets_select ON public.support_tickets FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR user_id = auth.uid()
    OR (company_id IS NOT NULL AND public.is_company_member(company_id))
  );
DROP POLICY IF EXISTS support_tickets_insert ON public.support_tickets;
CREATE POLICY support_tickets_insert ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'aberto'
    AND (company_id IS NULL OR public.is_company_member(company_id))
  );
DROP POLICY IF EXISTS support_tickets_admin_update ON public.support_tickets;
CREATE POLICY support_tickets_admin_update ON public.support_tickets FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

COMMIT;

-- =============================================================================
-- PÓS-EXECUÇÃO (MANUAL, APÓS O ADMIN OFICIAL REGISTAR E CONFIRMAR O E-MAIL):
--   Execute no SQL Editor (com privilégios de service_role/postgres):
--     SELECT public.bootstrap_primary_admin();
--   Devolverá true apenas se ip9481515@gmail.com existir em auth.users
--   com email_confirmed_at preenchido.
-- =============================================================================
