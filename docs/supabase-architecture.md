# IP PROFIT — Arquitectura da Base de Dados Supabase (Fase 2)

Migration versionada correspondente: `supabase/migrations/20261225000001_initial_schema.sql`

Esta proposta prepara o PostgreSQL no Supabase para transformar o **IP PROFIT** num SaaS multiempresa seguro, mantendo total compatibilidade com os módulos, cálculos e planos comerciais existentes.

> **Estado:** migration inicial revista e endurecida (sem segunda migration), pronta para revisão e aplicação manual no Supabase (**PostgreSQL 15+**). Nenhuma tabela foi criada automaticamente, nenhum SQL foi executado no Supabase e nenhum ficheiro da aplicação React foi alterado nesta fase.

---

## 1. Visão Geral das Tabelas (17 tabelas)

### Núcleo de Identidade, Segurança e Planos
| Tabela | Função | Notas de relação |
| --- | --- | --- |
| `plans` | Catálogo oficial dos planos (`start` 7.000 Kz, `business` 12.000 Kz, `enterprise` 15.000 Kz, 30 dias, ranks 1/2/3). | Referenciada por `subscriptions` e `activation_requests`. |
| `profiles` | Perfil de utilizador ligado 1:1 a `auth.users(id)`. | Criado por trigger `on_auth_user_created` sem conceder privilégios. Inclui backfill idempotente (`LEFT JOIN` + `ON CONFLICT (id) DO NOTHING`) para utilizadores já existentes em `auth.users` sem duplicar nem sobrescrever dados. |
| `platform_admins` | Lista autoritativa de administradores verificados no servidor via `auth.uid()`. | Sem `INSERT`/`UPDATE`/`DELETE` para `anon`/`authenticated`. |
| `companies` | Dados cadastrais, moeda, cotação manual ouro 24K, margem mínima e metas financeiras (`goal_*`). | Separada de utilizador e de subscrição. Trigger `guard_companies_update` protege `owner_user_id` e parâmetros financeiros quando não operacional. |
| `company_members` | Relação N:N entre `profiles` e `companies` com papel (`owner`, `admin`, `member`) e `job_title`. | Índice único parcial garante no máximo um `owner` activo por empresa. Hierarquia blindada por RLS + trigger `guard_company_members`. |
| `subscriptions` | Estado comercial actual da empresa (`plan_id`, `account_status`, `activation_date`, `expiration_date`, `demo_duration_days`). | 1:1 com `companies` (`UNIQUE(company_id)`). Escrita directa bloqueada para clientes. |
| `activation_requests` | Pedidos de contratação e renovação pendentes de confirmação manual via WhatsApp. | Trigger força `price_kz`/`cycle_days` do catálogo `plans` e `status='pendente'`. Apenas `owner`/`admin` da empresa cria novos pedidos; `company_id` imutável em `UPDATE`. |
| `commercial_settings` | Registo único (`id = 1`) com canal WhatsApp oficial e os dois métodos de pagamento (`Multicaixa Express` e `Transferência bancária`). | Começa vazio/inactivo (sem número nem IBAN inventados). |

### Domínio Empresarial (todos isolados por `company_id`)
| Tabela | Origem no frontend (`src/types.ts`) | Notas importantes |
| --- | --- | --- |
| `products` | `Product` | Custo unitário, preço de venda, tipo (`Produto`, `Serviço`, `Ourivesaria`), SKU opcional. `UNIQUE(id, company_id)` para FK composta. `company_id` imutável em `UPDATE`. |
| `sales` | `Sale` | `UNIQUE(company_id, code)` e `UNIQUE(id, company_id)` para FK composta. `margin_pct` em `numeric(12,4)`. `company_id` imutável em `UPDATE`. |
| `sale_items` | `SaleItem` | Duas FKs compostas: `(sale_id, company_id) -> sales(id, company_id)` (`ON DELETE CASCADE`) e `(product_id, company_id) -> products(id, company_id)` (`MATCH SIMPLE ON DELETE SET NULL (product_id)` — **PostgreSQL 15+**). Impede associar produtos de outra empresa e preserva o histórico financeiro ao eliminar um produto. `company_id` imutável em `UPDATE`. |
| `expenses` | `Expense` | Classificação `Directa` / `Operacional`. `company_id` imutável em `UPDATE`. |
| `calculations` | `CalculationRecord` | Simulações de preço/margem/markup (`margin_pct` e `markup_pct` em `numeric(12,4)`). Sem `UPDATE`. |
| `jewelry_records` | `JewelrySaleRecord \| JewelryBuyRecord` | Discriminado por `mode IN ('sale', 'buy')` com `CHECK` garantindo colunas coerentes; `margin_pct` e `markup_pct` em `numeric(12,4)`. Escrita exige plano `ENTERPRISE` (`rank >= 3`). Sem `UPDATE`. |
| `history_entries` | `HistoryEntry` | Campo `details` em `jsonb`. Append-only (sem `UPDATE` nem `DELETE`). |
| `notifications` | `NotificationItem` | Associada a `company_id` e/ou `user_id`. Trigger `guard_notifications_update` limita `UPDATE` de clientes ao campo `read`. |
| `support_tickets` | `SupportTicket` | Associada a `user_id` (obrigatório) e `company_id` (opcional). Clientes não fazem `UPDATE` nem `DELETE`. |

---

## 2. Relações Principais (ER Simplificado)

- `auth.users (1) ── (1) profiles` (com backfill seguro na migration inicial)
- `auth.users (1) ── (0..1) platform_admins`
- `profiles (1) ── (N) company_members (N) ── (1) companies` (máx. 1 `owner` activo por empresa)
- `companies (1) ── (1) subscriptions (N) ── (1) plans`
- `companies (1) ── (N) activation_requests (N) ── (1) plans`
- `companies (1) ── (N) products | sales | expenses | calculations | jewelry_records | history_entries | notifications | support_tickets`
- `sales (1) ── (N) sale_items` (FK composta `fk_sale_items_sale_company`: `(sale_id, company_id)`)
- `products (0..1) ── (N) sale_items` (FK composta `fk_sale_items_product_company`: `(product_id, company_id)`, `MATCH SIMPLE ON DELETE SET NULL (product_id)`)

---

## 3. Segurança, Administração e RLS

1. **Administrador oficial (`ip9481515@gmail.com`):**
   - Nunca é validado apenas por string no React nem por e-mail enviado do browser.
   - A função `public.is_platform_admin()` verifica `auth.uid()` na tabela `public.platform_admins` (`is_active = true`).
   - A função `public.bootstrap_primary_admin()` está **revogada** de `PUBLIC`, `anon` e `authenticated` — só pode ser executada no servidor (`postgres`/`service_role`), **exige `email_confirmed_at IS NOT NULL`** e lança erro explícito caso já exista outro UUID em `platform_admins` com o mesmo e-mail.

2. **Isolamento multiempresa (RLS + FKs compostas + `company_id` imutável):**
   - Todas as 17 tabelas têm `ENABLE ROW LEVEL SECURITY`.
   - `sale_items` valida simultaneamente `(sale_id, company_id)` e `(product_id, company_id)`. Ao apagar um produto, apenas `product_id` fica `NULL` (`ON DELETE SET NULL (product_id)`, compatível com **PostgreSQL 15+ / Supabase**), mantendo `company_id` e todos os valores históricos intactos.
   - Trigger `prevent_company_id_change()` impede alterar `company_id` em `activation_requests`, `products`, `sales`, `sale_items` e `expenses`.
   - `notifications` exige coerência estrita entre `company_id` e `user_id` em `SELECT`/`INSERT`/`UPDATE`, impedindo injecção de notificações noutras empresas.

3. **Matriz de permissões por papel empresarial (com subscrição operacional):**
   | Tabela | `member` (funcionário) | `owner` / `admin` | `platform_admin` |
   | --- | --- | --- | --- |
   | `products` | `SELECT` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Tudo |
   | `sales` / `sale_items` | `SELECT`, `INSERT` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Tudo |
   | `expenses` | `SELECT`, `INSERT` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Tudo |
   | `calculations` | `SELECT`, `INSERT` | `SELECT`, `INSERT`, `DELETE` | Tudo |
   | `jewelry_records` | `SELECT`, `INSERT` (`ENTERPRISE`) | `SELECT`, `INSERT` (`ENTERPRISE`), `DELETE` | Tudo |
   | `history_entries` | `SELECT`, `INSERT` | `SELECT`, `INSERT` | Tudo |
   | `activation_requests` | `SELECT` | `SELECT`, `INSERT` (`pendente`) | Tudo |
   | `companies` | `SELECT` | `SELECT`, `UPDATE` (sem `owner_user_id`) | Tudo |
   | `company_members` | `SELECT` | `owner`: gere `admin`/`member`; `admin`: gere apenas `member` | Tudo |
   | `notifications` | `SELECT`, `INSERT`, `UPDATE` (`read`) | `SELECT`, `INSERT`, `UPDATE` (`read`) | Tudo |
   | `support_tickets` | `SELECT`, `INSERT` (`aberto`) | `SELECT`, `INSERT` (`aberto`) | Tudo |

   - Nenhum funcionário (`member`) executa `DELETE` em nenhuma tabela, nem edita catálogo (`products`), pedidos de activação (`activation_requests`), vendas/despesas existentes ou cancelamentos.
   - `company_members`: sem auto-elevação (`user_id <> auth.uid()`), `company_id`/`user_id` imutáveis, índice único parcial garante no máximo um `owner` activo por empresa, e transferência de propriedade exclusivamente via RPC `transfer_company_ownership`.

4. **RPCs administrativas (`SECURITY DEFINER` + `is_platform_admin()` + validação de estados e `IF NOT FOUND`):**
   - `admin_activate_subscription`: valida empresa existente, plano activo e, quando `p_request_id` é informado, bloqueia (`FOR UPDATE`) e exige `status = 'pendente'` **antes** de activar a subscrição.
   - `admin_grant_demo`: valida empresa existente e plano activo; limita duração entre 1 e 90 dias.
   - `admin_renew_subscription`: exige subscrição existente (`IF NOT FOUND`) e bloqueia renovação directa de contas `Pendente` ou `Recusado`.
   - `admin_change_company_plan`: valida plano activo e subscrição existente (`IF NOT FOUND`).
   - `admin_suspend_company`: exige subscrição existente (`IF NOT FOUND`), bloqueia contas já `Suspenso` ou `Recusado`.
   - `admin_reactivate_company`: exige subscrição existente (`IF NOT FOUND`), **bloqueia `Pendente`, `Recusado`, `Activo`, `Demonstração`, `expiration_date IS NULL` e `Expirado` com data vencida**.
   - `admin_reject_access`: exige subscrição existente (`IF NOT FOUND`) e bloqueia contas já `Recusado`.
   - `admin_reject_activation_request`: exige pedido existente (`IF NOT FOUND`) e `status = 'pendente'`.

5. **Auditoria de permissões das funções (`SECURITY DEFINER` e triggers):**
   | Categoria | Funções | `PUBLIC` / `anon` | `authenticated` | Protecção interna |
   | --- | --- | --- | --- | --- |
   | Triggers internos | `set_updated_at`, `prevent_company_id_change`, `handle_new_auth_user`, `enforce_activation_request_defaults`, `guard_companies_update`, `guard_company_members`, `guard_notifications_update` | `REVOKE ALL` | `REVOKE ALL` | Executadas apenas por triggers PostgreSQL (`SET search_path = public`). |
   | Bootstrap de admin | `bootstrap_primary_admin` | `REVOKE ALL` | `REVOKE ALL` | Apenas `postgres`/SQL Editor; exige `email_confirmed_at IS NOT NULL` e verifica conflito de e-mail. |
   | Auxiliares RLS | `is_platform_admin`, `is_company_member`, `is_company_owner`, `is_company_owner_or_admin`, `company_has_operational_access`, `company_can_use_feature_rank` | `REVOKE ALL` | `GRANT EXECUTE` | `company_has_operational_access` e `company_can_use_feature_rank` exigem `is_platform_admin() OR is_company_member(p_company_id)`. |
   | RPCs de negócio | `create_company_with_pending_subscription`, `transfer_company_ownership` | `REVOKE ALL` | `GRANT EXECUTE` | Verificam `auth.uid()`, papéis e acesso operacional; flag transaccional local (`ip_profit.internal_owner_op`) usada e limpa imediatamente. |
   | RPCs administrativas | As 8 `admin_*` acima | `REVOKE ALL` | `GRANT EXECUTE` | Todas exigem `public.is_platform_admin()`, validam existência (`IF NOT FOUND`) e transições de estado. |

6. **Preservação de dados ao expirar/suspender:**
   - Políticas `SELECT` nas tabelas de domínio permitem leitura aos membros mesmo com conta `Expirada`/`Suspensa`/`Pendente`; políticas de escrita exigem `company_has_operational_access(company_id)` (`Activo` ou `Demonstração` dentro da validade).

---

## 4. Incompatibilidades e Pontos de Adaptação Detectados (para a Fase de Migração React)

1. **IDs de string vs `uuid`:** actualmente `src/types.ts` gera IDs como `prd-...`, `vnd-...`, `cmp-default`. No PostgreSQL todas as chaves primárias são `uuid` (mantendo `sales.code` como `VND-001`, etc.).
2. **`SaleItem.productId` anulável:** em `src/types.ts`, `SaleItem.productId` é `string` obrigatório; na BD, `sale_items.product_id` passa a `NULL` se o produto for eliminado (`ON DELETE SET NULL (product_id)`). Na Fase 3, ajustar para `string | null` e proteger `productSalesStats` em `AppContext.tsx`.
3. **Acoplamento de `Company`:** separa-se em `companies`, `profiles`/`company_members` e `subscriptions`.
4. **Nomes de campos camelCase vs snake_case e aliases de data:**
   - `Sale.date` → `sales.sale_date`
   - `Expense.date` → `expenses.expense_date`
   - `HistoryEntry.date` → `history_entries.entry_date`
   - `FinancialGoals` → colunas `goal_*` em `companies`
   - `JewelrySaleRecord.pieceName` / `JewelryBuyRecord.itemName` → coluna unificada `jewelry_records.item_name`
5. **`SupportTicket`:** na BD usa `user_id`, `company_id` (opcional) e estados operacionais (`aberto`, `em_analise`, `resolvido`, `fechado`).
6. **`NotificationItem`:** na BD tem `company_id` e/ou `user_id` (pelo menos um obrigatório).
7. **`ActivationRequest.paymentMethod`:** na BD já existe a coluna tipada `payment_method` (`multicaixa_express` | `bank_transfer`).
8. **`companies.logo_data_url`:** recomenda-se migrar futuramente de base64 para **Supabase Storage**.
9. **`commercial_settings` e `plans` no acesso `anon`:** leitura restrita a `authenticated`. Se futuramente existir landing/tabela pública de preços, apenas `plans` poderá abrir `SELECT` a `anon`.
10. **Requisito de versão PostgreSQL:** `ON DELETE SET NULL (product_id)` em `sale_items` requer **PostgreSQL 15 ou superior** (padrão actual dos projectos Supabase).
