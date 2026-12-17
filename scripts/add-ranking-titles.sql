-- Títulos nos rankings (selos) — migração ADITIVA.
-- Não altera nem apaga tabelas existentes. Pode ser executada mais de uma vez.
-- Execute SOMENTE depois de confirmar que a conexão aponta para o ambiente correto.
--
-- Reverter (remove apenas o que esta migração criou):
--   DROP TABLE IF EXISTS ranking_titles;
--   DROP TABLE IF EXISTS ranking_title_snapshots;
--   DELETE FROM system_configs WHERE key = 'ranking_titles_enabled';

-- Contagem de inscritos elegíveis congelada por torneio (gravada no primeiro fechamento).
CREATE TABLE IF NOT EXISTS ranking_title_snapshots (
  tournament_id INTEGER PRIMARY KEY REFERENCES tournaments(id) ON DELETE CASCADE,
  draw_kind VARCHAR(20) NOT NULL,
  eligible_count INTEGER NOT NULL CHECK (eligible_count >= 0),
  awarded_slots INTEGER NOT NULL CHECK (awarded_slots >= 0),
  captured_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Um título por participante e torneio (UNIQUE impede duplicação em reprocessamentos).
CREATE TABLE IF NOT EXISTS ranking_titles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  title_key VARCHAR(50) NOT NULL,
  tournament_name VARCHAR(255) NOT NULL,
  tournament_year INTEGER,
  final_position INTEGER NOT NULL,
  awarded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, tournament_id)
);

CREATE INDEX IF NOT EXISTS idx_ranking_titles_user ON ranking_titles(user_id);
CREATE INDEX IF NOT EXISTS idx_ranking_titles_tournament ON ranking_titles(tournament_id);

-- Chave liga/desliga. Começa DESLIGADA: nada é concedido nem exibido até virar 'true'.
INSERT INTO system_configs (key, value)
VALUES ('ranking_titles_enabled', 'false')
ON CONFLICT (key) DO NOTHING;
