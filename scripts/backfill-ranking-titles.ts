import 'dotenv/config';

import { sql } from '../lib/db';
import { syncTournamentTitles } from '../lib/titles';

async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--apply' && !/^--id=[1-9]\d*$/.test(arg))) {
    throw new Error('Use --id=NUMERO para um torneio e --apply para gravar.');
  }
  const idArg = args.find((arg) => arg.startsWith('--id='));
  const tournamentId = idArg ? Number(idArg.slice('--id='.length)) : null;
  const apply = process.argv.includes('--apply');
  const tournaments = await sql`
    SELECT id, name, status
    FROM tournaments
    WHERE status IN ('FINISHED', 'finished', 'completed')
      AND champion_id IS NOT NULL
      AND (${tournamentId}::int IS NULL OR id = ${tournamentId}::int)
    ORDER BY end_date DESC, id DESC
  `;

  if (tournamentId !== null && tournaments.length === 0) {
    throw new Error(`Torneio ${tournamentId} não encontrado entre os finalizados com campeão.`);
  }

  console.log(`Torneios finalizados com campeão: ${tournaments.length}`);
  for (const tournament of tournaments) {
    console.log(`- ${tournament.id}: ${tournament.name} (${tournament.status})`);
  }

  if (!apply) {
    console.log('\nModo de conferência: nenhum título foi gravado.');
    console.log('Para sincronizar, execute novamente com --apply.');
    return;
  }

  if ((await sql`SELECT value FROM system_configs WHERE key = 'ranking_titles_enabled'`)[0]?.value !== 'true') {
    throw new Error('ranking_titles_enabled não está como true; nenhum torneio foi sincronizado.');
  }

  let granted = 0;
  let skipped = 0;
  let errors = 0;

  for (const tournament of tournaments) {
    const result = await syncTournamentTitles(Number(tournament.id));
    if (result.status === 'granted') {
      granted++;
      console.log(
        `Sincronizado ${tournament.id} (${tournament.name}): ${result.winners} participante(s), ${result.slots} vaga(s), ${result.eligibleCount} inscrito(s) elegível(is).`,
      );
    } else if (result.status === 'error') {
      errors++;
      console.error(`Falha ao sincronizar ${tournament.id} (${tournament.name}).`);
    } else {
      skipped++;
      console.log(`Ignorado ${tournament.id} (${tournament.name}): ${result.status}.`);
    }
  }

  console.log(`\nResumo: ${granted} sincronizado(s), ${skipped} ignorado(s), ${errors} erro(s).`);
  if (errors > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error('Backfill de títulos interrompido:', error);
  process.exitCode = 1;
});
