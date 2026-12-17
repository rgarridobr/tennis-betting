// Títulos nos rankings: concessão, revogação e leitura.
// Isolado do ranking atual: só LÊ o ranking final (getTournamentRanking) e grava em tabelas próprias.
// Tudo é protegido por try/catch: se as tabelas não existirem ou algo falhar, o fluxo do admin segue igual.

import { sql } from '@/lib/db';
import { getTournamentRanking } from '@/lib/data';
import {
  computeTitleSlots,
  isFinalResultClosed,
  resolveTitleDrawKind,
  selectTitleWinners,
  titleCategoryFor,
  titleKeyFor,
  type TitleCategory,
} from '@/lib/titles-rules';

export const RANKING_TITLES_FLAG = 'ranking_titles_enabled';

export interface UserTitle {
  tournament_id: number;
  category: TitleCategory;
  title_key: string;
  tournament_name: string;
  tournament_year: number | null;
  final_position: number;
  /** Código do torneio (tournament_concepts.code), usado para o logo no tooltip. */
  concept_code: string | null;
}

export type TitleSyncResult =
  | { status: 'disabled' | 'not_closed' | 'not_eligible' | 'error' }
  | { status: 'granted'; eligibleCount: number; slots: number; winners: number };

/** Chave liga/desliga em system_configs. Qualquer falha = desligado. */
export async function isRankingTitlesEnabled(): Promise<boolean> {
  try {
    const rows = await sql`SELECT value FROM system_configs WHERE key = ${RANKING_TITLES_FLAG}`;
    return rows[0]?.value === 'true';
  } catch {
    return false;
  }
}

/**
 * Inscritos elegíveis: participantes não-admin, com conta ativa e chave enviada
 * (palpite na final). Palpites são bloqueados quando o torneio começa, então a
 * contagem reflete as inscrições válidas do início do torneio.
 */
async function countEligibleParticipants(tournamentId: number): Promise<number> {
  const rows = await sql`
    SELECT COUNT(DISTINCT ut.user_id)::int AS count
    FROM user_tournaments ut
    JOIN users u ON u.id = ut.user_id
    WHERE ut.tournament_id = ${tournamentId}
      AND u.is_admin = false
      AND u.is_deleted IS NOT TRUE
      AND EXISTS (
        SELECT 1 FROM predictions p
        JOIN bracket_matches bm ON bm.id = p.bracket_match_id
        WHERE p.user_id = ut.user_id
          AND bm.tournament_id = ${tournamentId}
          AND bm.round = (SELECT MAX(round) FROM bracket_matches WHERE tournament_id = ${tournamentId})
      )
  `;
  return Number(rows[0]?.count || 0);
}

/** Remove os títulos do torneio. dropSnapshot também descongela a contagem (reset completo). */
export async function revokeTournamentTitles(
  tournamentId: number,
  options: { dropSnapshot?: boolean } = {},
): Promise<void> {
  try {
    await sql`DELETE FROM ranking_titles WHERE tournament_id = ${tournamentId}`;
    if (options.dropSnapshot) {
      await sql`DELETE FROM ranking_title_snapshots WHERE tournament_id = ${tournamentId}`;
    }
  } catch (error) {
    if (!isMissingTable(error)) console.error('[ranking-titles] revoke failed', tournamentId, error);
  }
}

/** Antes da migração as tabelas não existem: isso não é erro, a funcionalidade só fica inativa. */
function isMissingTable(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '42P01';
}

/**
 * Deixa os títulos do torneio coerentes com o estado atual. Idempotente:
 * - resultado final não fechado → remove títulos (vale mesmo com a chave desligada);
 * - fechado e chave ligada → recalcula a partir do ranking final e grava (upsert + remoção dos que saíram).
 */
export async function syncTournamentTitles(tournamentId: number): Promise<TitleSyncResult> {
  try {
    const rows = await sql`
      SELECT t.id, t.name, t.year, t.start_date, t.status, t.champion_id, t.category,
             tc.code AS concept_code, tc.draw_size AS concept_draw_size
      FROM tournaments t
      LEFT JOIN tournament_concepts tc ON tc.id = t.tournament_concept_id
      WHERE t.id = ${tournamentId}
    `;
    const t = rows[0];
    if (!t) return { status: 'not_eligible' };

    if (!isFinalResultClosed({ status: t.status, champion_id: t.champion_id })) {
      await revokeTournamentTitles(tournamentId);
      return { status: 'not_closed' };
    }

    if (!(await isRankingTitlesEnabled())) return { status: 'disabled' };

    const kind = resolveTitleDrawKind({
      category: t.category,
      concept_code: t.concept_code,
      concept_draw_size: t.concept_draw_size,
    });
    if (!kind) {
      await revokeTournamentTitles(tournamentId);
      return { status: 'not_eligible' };
    }

    // Contagem congelada: gravada no primeiro fechamento e reutilizada nos reprocessamentos.
    const liveCount = await countEligibleParticipants(tournamentId);
    await sql`
      INSERT INTO ranking_title_snapshots (tournament_id, draw_kind, eligible_count, awarded_slots)
      VALUES (${tournamentId}, ${kind}, ${liveCount}, ${computeTitleSlots(kind, liveCount)})
      ON CONFLICT (tournament_id) DO NOTHING
    `;
    const snap = await sql`SELECT eligible_count FROM ranking_title_snapshots WHERE tournament_id = ${tournamentId}`;
    const eligibleCount = Number(snap[0]?.eligible_count ?? liveCount);
    const slots = computeTitleSlots(kind, eligibleCount);

    const ranking = await getTournamentRanking(tournamentId, 100000);
    const winners = selectTitleWinners(ranking, slots);

    const year = t.year ?? (t.start_date ? new Date(t.start_date).getFullYear() : null);
    const userIds = winners.map((w) => w.user_id);
    const positions = winners.map((w) => w.position);

    // Uma única instrução: grava os vencedores e remove quem não é mais vencedor (atômico e sem duplicar).
    await sql`
      WITH upserted AS (
        INSERT INTO ranking_titles (
          user_id, tournament_id, category, title_key, tournament_name, tournament_year, final_position
        )
        SELECT w.user_id, ${tournamentId}, ${titleCategoryFor(kind)}, ${titleKeyFor(kind, t.concept_code)},
               ${t.name}, ${year}, w.position
        FROM unnest(${userIds}::int[], ${positions}::int[]) AS w(user_id, position)
        ON CONFLICT (user_id, tournament_id) DO UPDATE SET
          category = EXCLUDED.category,
          title_key = EXCLUDED.title_key,
          tournament_name = EXCLUDED.tournament_name,
          tournament_year = EXCLUDED.tournament_year,
          final_position = EXCLUDED.final_position,
          updated_at = NOW()
        RETURNING user_id
      )
      DELETE FROM ranking_titles
      WHERE tournament_id = ${tournamentId}
        AND user_id <> ALL(${userIds}::int[])
    `;

    return { status: 'granted', eligibleCount, slots, winners: winners.length };
  } catch (error) {
    if (!isMissingTable(error)) console.error('[ranking-titles] sync failed', tournamentId, error);
    return { status: 'error' };
  }
}

function mapTitle(r: Record<string, unknown>): UserTitle {
  return {
    tournament_id: Number(r.tournament_id),
    category: r.category as TitleCategory,
    title_key: String(r.title_key),
    tournament_name: String(r.tournament_name),
    tournament_year: r.tournament_year == null ? null : Number(r.tournament_year),
    final_position: Number(r.final_position),
    concept_code: r.concept_code == null ? null : String(r.concept_code),
  };
}

/** Títulos por participante (mais recentes primeiro). Chave desligada → vazio. */
export async function getTitlesForUsers(userIds: number[]): Promise<Record<number, UserTitle[]>> {
  const result: Record<number, UserTitle[]> = {};
  if (userIds.length === 0 || !(await isRankingTitlesEnabled())) return result;
  try {
    const rows = await sql`
      SELECT rt.user_id, rt.tournament_id, rt.category, rt.title_key, rt.tournament_name,
             rt.tournament_year, rt.final_position, tc.code AS concept_code
      FROM ranking_titles rt
      JOIN tournaments t ON t.id = rt.tournament_id
      LEFT JOIN tournament_concepts tc ON tc.id = t.tournament_concept_id
      WHERE rt.user_id = ANY(${userIds}::int[])
        AND t.status IN ('FINISHED', 'finished', 'completed')
      ORDER BY t.end_date DESC, rt.tournament_id DESC
    `;
    for (const r of rows) {
      const uid = Number(r.user_id);
      (result[uid] ||= []).push(mapTitle(r));
    }
  } catch (error) {
    console.error('[ranking-titles] read failed', error);
  }
  return result;
}

export async function getUserTitles(userId: number): Promise<UserTitle[] | null> {
  if (!(await isRankingTitlesEnabled())) return null;
  const map = await getTitlesForUsers([userId]);
  return map[userId] || [];
}
