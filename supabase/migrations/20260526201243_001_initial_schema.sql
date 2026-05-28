/*
  # Financial Assistant Initial Schema

  1. Purpose
    - Creates the foundational database structure for "Finanças Pro"
    - Enables financial tracking with statements, transactions, categories, and goals
  
  2. New Tables
    - `usuarios` (user profiles extending auth.users)
      - `id` (uuid, primary key, references auth.users)
      - `nome` (text, user's display name)
      - `avatar_url` (text, optional profile picture)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `categorias` (transaction categories)
      - `id` (uuid, primary key)
      - `nome` (text, category name)
      - `cor` (text, hex color code)
      - `icone` (text, lucide icon name)
      - `tipo` (text, 'receita' or 'despesa')
      - `ordem` (integer, display order)
      - `created_at` (timestamp)
    
    - `extratos` (bank statements)
      - `id` (uuid, primary key)
      - `user_id` (uuid, references usuarios)
      - `nome_arquivo` (text, original file name)
      - `periodo_referencia` (text, e.g., "Abril 2026")
      - `data_inicio` (date, statement start date)
      - `data_fim` (date, statement end date)
      - `total_receitas` (decimal, sum of income)
      - `total_despesas` (decimal, sum of expenses)
      - `status` (text, 'processando' or 'concluido')
      - `created_at` (timestamp)
    
    - `transacoes` (individual transactions)
      - `id` (uuid, primary key)
      - `extrato_id` (uuid, references extratos)
      - `categoria_id` (uuid, references categorias)
      - `descricao` (text, transaction description)
      - `valor` (decimal, transaction amount)
      - `data` (date, transaction date)
      - `tipo` (text, 'receita' or 'despesa')
      - `created_at` (timestamp)
    
    - `metas` (financial goals)
      - `id` (uuid, primary key)
      - `user_id` (uuid, references usuarios)
      - `titulo` (text, goal title)
      - `descricao` (text, goal description)
      - `valor_meta` (decimal, target amount)
      - `valor_atual` (decimal, current saved amount)
      - `data_limite` (date, deadline)
      - `status` (text, 'em_andamento', 'concluida', 'cancelada')
      - `created_at` (timestamp)
    
    - `orcamentos` (budget limits per category)
      - `id` (uuid, primary key)
      - `user_id` (uuid, references usuarios)
      - `categoria_id` (uuid, references categorias)
      - `limite` (decimal, monthly budget limit)
      - `mes` (integer, 1-12)
      - `ano` (integer, year)
      - `created_at` (timestamp)

  3. Security
    - Enable RLS on all tables
    - Policies ensure users can only access their own data
*/

-- Create usuarios table
CREATE TABLE IF NOT EXISTS usuarios (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text DEFAULT '',
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create categorias table
CREATE TABLE IF NOT EXISTS categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  cor text DEFAULT '#6B7280',
  icone text DEFAULT 'tag',
  tipo text NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  ordem integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create extratos table
CREATE TABLE IF NOT EXISTS extratos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome_arquivo text NOT NULL,
  periodo_referencia text,
  data_inicio date,
  data_fim date,
  total_receitas decimal DEFAULT 0,
  total_despesas decimal DEFAULT 0,
  status text DEFAULT 'processando' CHECK (status IN ('processando', 'concluido')),
  created_at timestamptz DEFAULT now()
);

-- Create transacoes table
CREATE TABLE IF NOT EXISTS transacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  extrato_id uuid NOT NULL REFERENCES extratos(id) ON DELETE CASCADE,
  categoria_id uuid REFERENCES categorias(id),
  descricao text NOT NULL,
  valor decimal NOT NULL,
  data date NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  created_at timestamptz DEFAULT now()
);

-- Create metas table
CREATE TABLE IF NOT EXISTS metas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descricao text,
  valor_meta decimal NOT NULL,
  valor_atual decimal DEFAULT 0,
  data_limite date,
  status text DEFAULT 'em_andamento' CHECK (status IN ('em_andamento', 'concluida', 'cancelada')),
  created_at timestamptz DEFAULT now()
);

-- Create orcamentos table
CREATE TABLE IF NOT EXISTS orcamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria_id uuid NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
  limite decimal NOT NULL,
  mes integer NOT NULL CHECK (mes >= 1 AND mes <= 12),
  ano integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, categoria_id, mes, ano)
);

-- Enable RLS on all tables
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE extratos ENABLE ROW LEVEL SECURITY;
ALTER TABLE transacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE metas ENABLE ROW LEVEL SECURITY;
ALTER TABLE orcamentos ENABLE ROW LEVEL SECURITY;

-- Create policies for usuarios
CREATE POLICY "Users can read own profile"
  ON usuarios FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON usuarios FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON usuarios FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create policies for categorias (public read)
CREATE POLICY "Anyone can read categorias"
  ON categorias FOR SELECT
  TO authenticated
  USING (true);

-- Create policies for extratos
CREATE POLICY "Users can read own extratos"
  ON extratos FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own extratos"
  ON extratos FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own extratos"
  ON extratos FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own extratos"
  ON extratos FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create policies for transacoes
CREATE POLICY "Users can read transacoes from own extratos"
  ON transacoes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM extratos
      WHERE extratos.id = transacoes.extrato_id
      AND extratos.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert transacoes to own extratos"
  ON transacoes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM extratos
      WHERE extratos.id = transacoes.extrato_id
      AND extratos.user_id = auth.uid()
    )
  );

-- Create policies for metas
CREATE POLICY "Users can read own metas"
  ON metas FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own metas"
  ON metas FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own metas"
  ON metas FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own metas"
  ON metas FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create policies for orcamentos
CREATE POLICY "Users can read own orcamentos"
  ON orcamentos FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own orcamentos"
  ON orcamentos FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own orcamentos"
  ON orcamentos FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own orcamentos"
  ON orcamentos FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Insert default categories
INSERT INTO categorias (nome, cor, icone, tipo, ordem) VALUES
('Salário', '#10B981', 'briefcase', 'receita', 1),
('Investimentos', '#3B82F6', 'trending-up', 'receita', 2),
('Freelance', '#8B5CF6', 'laptop', 'receita', 3),
('Outros Rendimentos', '#6B7280', 'plus-circle', 'receita', 4),
('Moradia', '#EF4444', 'home', 'despesa', 1),
('Alimentação', '#F59E0B', 'utensils', 'despesa', 2),
('Transporte', '#3B82F6', 'car', 'despesa', 3),
('Lazer', '#EC4899', 'gamepad-2', 'despesa', 4),
('Saúde', '#14B8A6', 'heart-pulse', 'despesa', 5),
('Educação', '#F97316', 'graduation-cap', 'despesa', 6),
('Compras', '#A855F7', 'shopping-bag', 'despesa', 7),
('Delivery', '#EAB308', 'bike', 'despesa', 8),
('Serviços', '#6366F1', 'wrench', 'despesa', 9),
('Outros', '#6B7280', 'more-horizontal', 'despesa', 10);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_extratos_user_id ON extratos(user_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_extrato_id ON transacoes(extrato_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_categoria_id ON transacoes(categoria_id);
CREATE INDEX IF NOT EXISTS idx_metas_user_id ON metas(user_id);
CREATE INDEX IF NOT EXISTS idx_orcamentos_user_id ON orcamentos(user_id);
