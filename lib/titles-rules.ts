// Regras puras dos títulos nos rankings (sem acesso a banco), para poder simular e testar.

export type TitleCategory = 'GRAND_SLAM' | 'MASTERS_1000' | 'ATP_500';
export type TitleDrawKind = 'GS_128' | 'M1000_96' | 'M1000_56' | 'ATP500_32' | 'ATP500_48';

/** 1 selo a cada N inscritos elegíveis (regra confirmada: incremento informado). */
export const TITLE_STEP: Record<TitleDrawKind, number> = {
  GS_128: 20,
  M1000_96: 18,
  M1000_56: 16,
  ATP500_32: 15,
  ATP500_48: 15,
};

export const GRAND_SLAM_CODES = ['AUSTRALIAN_OPEN', 'ROLAND_GARROS', 'WIMBLEDON', 'US_OPEN'] as const;
export type GrandSlamCode = (typeof GRAND_SLAM_CODES)[number];

/** Masters 1000 com chave de 56 (os demais Masters conhecidos têm chave de 96). */
const MASTERS_56_CODES = ['MONTE_CARLO', 'PARIS_MASTERS'];
const MASTERS_96_CODES = [
  'INDIAN_WELLS',
  'MIAMI_OPEN',
  'MADRID_OPEN',
  'ROME_MASTERS',
  'CANADA_MASTERS',
  'CINCINNATI_MASTERS',
  'SHANGHAI_MASTERS',
];

const FINISHED_STATUSES = ['FINISHED', 'finished', 'completed'];

export interface TitleTournamentInfo {
  status: string | null;
  champion_id: number | null;
  category: string | null;
  concept_code: string | null;
  concept_draw_size: number | null;
}

/** Resultado final fechado: status finalizado e campeão definido. */
export function isFinalResultClosed(t: Pick<TitleTournamentInfo, 'status' | 'champion_id'>): boolean {
  return !!t.status && FINISHED_STATUSES.includes(t.status) && t.champion_id != null;
}

/**
 * Tipo de chave para a premiação. Retorna null quando o torneio não é elegível:
 * categoria fora da regra, torneio sem conceito (cadastro manual não reconhecido)
 * ou ATP 500 com chave fora das regras previstas.
 */
export function resolveTitleDrawKind(
  t: Pick<TitleTournamentInfo, 'category' | 'concept_code' | 'concept_draw_size'>,
): TitleDrawKind | null {
  const code = t.concept_code;
  if (!code) return null;
  if (t.category === 'GRAND_SLAM') {
    return (GRAND_SLAM_CODES as readonly string[]).includes(code) ? 'GS_128' : null;
  }
  if (t.category === 'MASTERS_1000') {
    if (MASTERS_56_CODES.includes(code)) return 'M1000_56';
    if (MASTERS_96_CODES.includes(code)) return 'M1000_96';
    return null;
  }
  if (t.category === 'ATP_500') {
    if (Number(t.concept_draw_size) === 32) return 'ATP500_32';
    if (code === 'WASHINGTON' && Number(t.concept_draw_size) === 48) return 'ATP500_48';
    return null;
  }
  return null;
}

/** Quantidade de colocações premiadas: floor(inscritos / incremento). Abaixo do mínimo = 0. */
export function computeTitleSlots(kind: TitleDrawKind, eligibleCount: number): number {
  if (!Number.isFinite(eligibleCount) || eligibleCount <= 0) return 0;
  return Math.floor(Math.floor(eligibleCount) / TITLE_STEP[kind]);
}

/** Chave do selo: o código de cada Grand Slam (selo próprio) ou a categoria. */
export function titleKeyFor(kind: TitleDrawKind, conceptCode: string | null): string {
  if (kind === 'GS_128') return conceptCode as string;
  return kind === 'ATP500_32' || kind === 'ATP500_48' ? 'ATP_500' : 'MASTERS_1000';
}

export function titleCategoryFor(kind: TitleDrawKind): TitleCategory {
  if (kind === 'GS_128') return 'GRAND_SLAM';
  return kind === 'ATP500_32' || kind === 'ATP500_48' ? 'ATP_500' : 'MASTERS_1000';
}

export interface TitleRankingRow {
  user_id: number;
  total_points: number;
  hit_champion?: boolean;
  hit_both?: boolean;
  correct_predictions: number;
  global_points?: number;
}

/** Empate = igualdade em todos os critérios de desempate do ranking (o nome só ordena a exibição). */
export function isRankingTie(a: TitleRankingRow, b: TitleRankingRow): boolean {
  return (
    a.total_points === b.total_points &&
    Boolean(a.hit_champion) === Boolean(b.hit_champion) &&
    Boolean(a.hit_both) === Boolean(b.hit_both) &&
    a.correct_predictions === b.correct_predictions &&
    (a.global_points || 0) === (b.global_points || 0)
  );
}

export interface TitleWinner {
  user_id: number;
  /** Posição compartilhada entre empatados (ex.: 1, 2, 2, 4). */
  position: number;
}

/**
 * Recebe o ranking final já ordenado pelo app e devolve quem recebe o título.
 * Empatados com a última colocação premiada também recebem.
 */
export function selectTitleWinners(sortedRanking: TitleRankingRow[], slots: number): TitleWinner[] {
  if (slots <= 0 || sortedRanking.length === 0) return [];
  const cut = Math.min(slots, sortedRanking.length);
  const last = sortedRanking[cut - 1];
  let end = cut;
  while (end < sortedRanking.length && isRankingTie(sortedRanking[end], last)) end++;

  const winners: TitleWinner[] = [];
  for (let i = 0; i < end; i++) {
    const position =
      i > 0 && isRankingTie(sortedRanking[i], sortedRanking[i - 1]) ? winners[i - 1].position : i + 1;
    winners.push({ user_id: sortedRanking[i].user_id, position });
  }
  return winners;
}
