// Simulação das regras de títulos (sem banco). Rodar: npx tsx scripts/simulate-ranking-titles.ts
import assert from 'node:assert/strict';
import {
  computeTitleSlots,
  isFinalResultClosed,
  resolveTitleDrawKind,
  selectTitleWinners,
  TITLE_STEP,
  type TitleDrawKind,
  type TitleRankingRow,
} from '../lib/titles-rules';

let checks = 0;
const ok = (cond: unknown, msg: string) => {
  assert.ok(cond, msg);
  checks++;
};

// 1. Faixas: abaixo, início e fim de cada intervalo, e acima.
const LABEL: Record<TitleDrawKind, string> = {
  GS_128: 'Grand Slam (128)',
  M1000_96: 'Masters 1000 (96)',
  M1000_56: 'Masters 1000 (56)',
  ATP500_32: 'ATP 500 (32)',
  ATP500_48: 'ATP 500 (Washington, 48)',
};
console.log('Faixas (inscritos elegíveis → colocações premiadas)');
for (const kind of Object.keys(TITLE_STEP) as TitleDrawKind[]) {
  const step = TITLE_STEP[kind];
  const rows: string[] = [];
  ok(computeTitleSlots(kind, 0) === 0, `${kind} 0`);
  ok(computeTitleSlots(kind, step - 1) === 0, `${kind} abaixo do mínimo`);
  rows.push(`${step - 1}→0`);
  for (let band = 1; band <= 4; band++) {
    const start = band * step;
    const end = (band + 1) * step - 1;
    ok(computeTitleSlots(kind, start) === band, `${kind} início faixa ${band}`);
    ok(computeTitleSlots(kind, end) === band, `${kind} fim faixa ${band}`);
    ok(computeTitleSlots(kind, end + 1) === band + 1, `${kind} acima faixa ${band}`);
    rows.push(`${start}–${end}→${band}`);
  }
  console.log(`  ${LABEL[kind].padEnd(18)} ${rows.join('  ')}`);
}

// 2. Tipo de chave por conceito.
const kindOf = (category: string, code: string | null, draw: number | null = null) =>
  resolveTitleDrawKind({ category, concept_code: code, concept_draw_size: draw });
ok(kindOf('GRAND_SLAM', 'WIMBLEDON') === 'GS_128', 'Wimbledon');
ok(kindOf('MASTERS_1000', 'MONTE_CARLO', 56) === 'M1000_56', 'Monte Carlo 56');
ok(kindOf('MASTERS_1000', 'PARIS_MASTERS', 56) === 'M1000_56', 'Paris 56');
ok(kindOf('MASTERS_1000', 'CANADA_MASTERS', 56) === 'M1000_96', 'Canadá 96 (ignora draw_size antigo do seed)');
ok(kindOf('MASTERS_1000', 'INDIAN_WELLS', 96) === 'M1000_96', 'Indian Wells 96');
ok(kindOf('ATP_500', 'ROTTERDAM', 32) === 'ATP500_32', 'Rotterdam 32');
ok(kindOf('ATP_500', 'WASHINGTON', 48) === 'ATP500_48', 'Washington 48');
ok(kindOf('ATP_500', 'BARCELONA', 48) === null, 'Barcelona 48 fica de fora');
ok(kindOf('ATP_250', 'ANY', 32) === null, 'ATP 250 fora');
ok(kindOf('MASTERS_1000', null) === null, 'sem conceito fica de fora');
console.log('Tipos de chave: ok');

// 3. Torneio fechado.
ok(isFinalResultClosed({ status: 'FINISHED', champion_id: 1 }), 'finalizado com campeão');
ok(!isFinalResultClosed({ status: 'FINISHED', champion_id: null }), 'sem campeão');
ok(!isFinalResultClosed({ status: 'IN_PROGRESS', champion_id: null }), 'reaberto');
ok(!isFinalResultClosed({ status: 'STANDBY', champion_id: null }), 'resetado');
console.log('Fechamento: ok');

// 4. Empates (ranking já ordenado como o app ordena).
const row = (user_id: number, total_points: number, extra: Partial<TitleRankingRow> = {}): TitleRankingRow => ({
  user_id,
  total_points,
  correct_predictions: 10,
  global_points: 100,
  hit_champion: false,
  hit_both: false,
  ...extra,
});
const ids = (w: { user_id: number }[]) => w.map((x) => x.user_id);

// Empate antes do corte (2 vagas): 1º e 2º empatados, 3º fora.
let w = selectTitleWinners([row(1, 50), row(2, 50), row(3, 40)], 2);
ok(JSON.stringify(ids(w)) === '[1,2]', 'empate antes do corte');
ok(w[1].position === 1, 'posição compartilhada');
// Empate no corte: 2º e 3º empatados → 3 títulos.
w = selectTitleWinners([row(1, 60), row(2, 50), row(3, 50), row(4, 40)], 2);
ok(JSON.stringify(ids(w)) === '[1,2,3]', 'empate no corte premia todos');
ok(JSON.stringify(w.map((x) => x.position)) === '[1,2,2]', 'posições 1,2,2');
// Empate depois do corte: 3º e 4º empatados, não premiados.
w = selectTitleWinners([row(1, 60), row(2, 50), row(3, 40), row(4, 40)], 2);
ok(JSON.stringify(ids(w)) === '[1,2]', 'empate depois do corte');
// Mesmos pontos, mas desempate diferente (acertou campeão) → não é empate.
w = selectTitleWinners([row(1, 50, { hit_champion: true }), row(2, 50)], 1);
ok(JSON.stringify(ids(w)) === '[1]', 'desempate por campeão');
// Desempate só pelo nome → é empate.
w = selectTitleWinners([row(1, 50), row(2, 50)], 1);
ok(JSON.stringify(ids(w)) === '[1,2]', 'nome não desempata título');
// Abaixo do mínimo / ranking menor que as vagas.
ok(selectTitleWinners([row(1, 50)], 0).length === 0, 'sem vagas');
ok(selectTitleWinners([row(1, 50)], 3).length === 1, 'vagas > participantes');
console.log('Empates: ok');

// 5. Reprocessamento e correção (modelo da gravação: upsert dos vencedores + remoção dos demais).
const store = new Map<string, number>();
const apply = (tournamentId: number, winners: { user_id: number; position: number }[]) => {
  for (const x of winners) store.set(`${x.user_id}:${tournamentId}`, x.position);
  for (const key of [...store.keys()]) {
    const [uid, tid] = key.split(':').map(Number);
    if (tid === tournamentId && !winners.some((x) => x.user_id === uid)) store.delete(key);
  }
};
const ranking = [row(1, 60), row(2, 50), row(3, 40)];
apply(7, selectTitleWinners(ranking, 2));
apply(7, selectTitleWinners(ranking, 2));
ok(store.size === 2, 'reprocessar não duplica');
apply(7, selectTitleWinners([row(3, 70), row(1, 60), row(2, 50)], 2)); // correção de resultado
ok(store.has('3:7') && store.has('1:7') && !store.has('2:7'), 'correção troca vencedores');
apply(7, []); // reabertura
ok(store.size === 0, 'reabertura remove títulos');
console.log('Reprocessamento e correção: ok');

console.log(`\n${checks} verificações passaram.`);
