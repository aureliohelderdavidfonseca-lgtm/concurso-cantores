-- Habilitar extensão para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabela cantores
CREATE TABLE cantores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  numero INTEGER NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  foto_url TEXT,
  video_url TEXT,
  descricao TEXT,
  igreja TEXT,
  ativo BOOLEAN DEFAULT true,
  ordem INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela votos
CREATE TABLE votos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cantor_id UUID NOT NULL REFERENCES cantores(id) ON DELETE CASCADE,
  nome_votante TEXT,
  telefone_votante TEXT NOT NULL,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(telefone_votante, cantor_id)
);

-- Tabela configuracoes
CREATE TABLE configuracoes (
  id INTEGER PRIMARY KEY,
  titulo_concurso TEXT DEFAULT 'Concurso de Cantores',
  votacao_aberta BOOLEAN DEFAULT false,
  mostrar_ranking BOOLEAN DEFAULT true
);

-- Inserir configuração inicial
INSERT INTO configuracoes (id, titulo_concurso, votacao_aberta, mostrar_ranking)
VALUES (1, 'Concurso de Cantores', false, true)
ON CONFLICT (id) DO NOTHING;

-- Ativar Row Level Security
ALTER TABLE cantores ENABLE ROW LEVEL SECURITY;
ALTER TABLE votos ENABLE ROW LEVEL SECURITY;
ALTER TABLE configuracoes ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para cantores
-- Público pode SELECT cantores ativos
CREATE POLICY "Público pode ver cantores ativos"
  ON cantores FOR SELECT
  USING (ativo = true);

-- Admin autenticado pode INSERT/UPDATE/DELETE cantores
CREATE POLICY "Admin pode gerir cantores"
  ON cantores FOR ALL
  USING (auth.role() = 'authenticated');

-- Políticas RLS para votos
-- Público pode INSERT votos
CREATE POLICY "Público pode votar"
  ON votos FOR INSERT
  WITH CHECK (true);

-- Público pode SELECT votos (para ranking)
CREATE POLICY "Público pode ver votos"
  ON votos FOR SELECT
  USING (true);

-- Admin autenticado pode SELECT/DELETE votos
CREATE POLICY "Admin pode ver e apagar votos"
  ON votos FOR ALL
  USING (auth.role() = 'authenticated');

-- Políticas RLS para configuracoes
-- Público pode SELECT configuracoes
CREATE POLICY "Público pode ver configuracoes"
  ON configuracoes FOR SELECT
  USING (true);

-- Admin autenticado pode UPDATE configuracoes
CREATE POLICY "Admin pode atualizar configuracoes"
  ON configuracoes FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Criar VIEW ranking_cantores
CREATE VIEW ranking_cantores AS
SELECT 
  c.id,
  c.numero,
  c.nome,
  c.foto_url,
  c.igreja,
  c.ordem,
  c.ativo,
  COUNT(v.id) as total_votos
FROM cantores c
LEFT JOIN votos v ON c.id = v.cantor_id
WHERE c.ativo = true
GROUP BY c.id, c.numero, c.nome, c.foto_url, c.igreja, c.ordem, c.ativo
ORDER BY total_votos DESC, c.ordem ASC;

-- Ativar Realtime para as tabelas (postgres_changes)
ALTER PUBLICATION supabase_realtime ADD TABLE votos;
ALTER PUBLICATION supabase_realtime ADD TABLE cantores;
ALTER PUBLICATION supabase_realtime ADD TABLE configuracoes;

-- Criar índices para melhor performance
CREATE INDEX idx_votos_cantor_id ON votos(cantor_id);
CREATE INDEX idx_votos_telefone ON votos(telefone_votante);
CREATE INDEX idx_cantores_ativo ON cantores(ativo);
CREATE INDEX idx_cantores_ordem ON cantores(ordem);

-- Criar bucket de Storage (isto é feito via dashboard do Supabase)
-- Nome do bucket: fotos-cantores
-- Público para leitura
-- Apenas admin autenticado pode upload/update/delete
