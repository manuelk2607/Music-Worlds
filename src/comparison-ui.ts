import type { ComparisonFact, Metric } from './core/comparison-facts';
import { comparisonLengths, scoredDifficulty } from './core/game-options';
import type { comparisonsView } from './core/higher-or-lower';
import { date, type Locale } from './i18n';
import type { MessageKey } from './i18n/de';

export type ComparisonRoom = ReturnType<typeof comparisonsView>;
type Tr = (key: MessageKey, values?: Record<string, string | number>) => string;

export function comparisonContent(room: ComparisonRoom, host: boolean, locale: Locale, tr: Tr, n: (v: number) => string, esc: (v: unknown) => string) {
  const { settings, current, outcomes, playerResults, own, answered } = room.comparisons;
  const button = (action: string, key: MessageKey, kind = 'primary') =>
    `<button class="${kind}" data-battle-action="${action}">${tr(key)}</button>`;
  const rematch = host ? button('rematch', 'room.backLobby') : '';
  if (room.phase === 'lobby') {
    return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('compare.description')}</p><p>${tr('compare.rule')}</p>
      ${host ? `<form id="comparison-settings"><div class="form-grid">
        <label>${tr('scored.difficulty')}<select name="difficulty">${scoredDifficulty.map(mode =>
          `<option value="${mode}" ${mode === settings.difficulty ? 'selected' : ''}>${tr(`scored.difficulty.${mode}`)}</option>`).join('')}</select></label>
        <label>${tr('room.rounds')}<select name="rounds">${comparisonLengths.map(rounds =>
          `<option value="${rounds}" ${rounds === settings.rounds ? 'selected' : ''}>${n(rounds)}</option>`).join('')}</select></label>
      </div><button class="small ghost">${tr('room.saveSettings')}</button></form>${button('start', 'room.start')}` :
      `<p>${tr(`scored.difficulty.${settings.difficulty}`)}</p><p>${tr('room.waitHost')}</p>`}`;
  }
  if (room.phase === 'aborted') return `<h2>${tr('battle.aborted')}</h2>${rematch}`;

  const value = (metric: Metric, amount: number) => {
    if (metric === 'tracks') return tr('compare.trackCount', { count: n(amount) });
    const iso = new Date(amount).toISOString().slice(0, 10);
    return `<time datetime="${iso}">${date(locale, iso, { dateStyle: 'long', timeZone: 'UTC' })}</time>`;
  };
  const card = (subject: Pick<ComparisonFact, 'title' | 'artist' | 'market'> & Partial<Pick<ComparisonFact, 'value' | 'source'>>, metric: Metric) =>
    `<article class="battle-choice compare-card">
      <h3 lang="und"><bdi>${esc(subject.title)}</bdi></h3>
      <p><bdi lang="und">${esc(subject.artist)}</bdi> · ${tr(`timeline.market.${subject.market}`)}</p>
      <strong>${subject.value === undefined ? tr('compare.unknown') : value(metric, subject.value)}</strong>
      ${subject.source ? `<a href="${esc(subject.source)}" rel="noopener noreferrer" target="_blank" class="button small ghost">${tr('compare.source')}</a>` : ''}
    </article>`;
  const label = (metric: Metric, direction: 'lower' | 'higher') =>
    tr(metric === 'tracks' ? `compare.tracks.${direction}` : `compare.date.${direction}`);
  const answer = (outcome: typeof outcomes[number]) =>
    `<p id="comparison-feedback" role="status" tabindex="-1">${tr('compare.solution', { direction: label(outcome.comparison.metric, outcome.correct) })}
      ${outcome.own?.correct ? tr('scored.awarded', { points: n(outcome.own.points), streak: n(outcome.own.streak) }) :
        tr(outcome.own?.answer ? 'compare.incorrect' : 'compare.timedOut')}</p>`;
  const latest = outcomes.at(-1), roundIndex = room.roundIndex;
  if (room.phase === 'finished') {
    const sorted = [...playerResults].sort((a, b) => b.score - a.score), top = sorted[0]?.score ?? 0;
    return `<h2>${tr('battle.results')}</h2>
      ${latest ? answer(latest) : ''}<ul class="battle-results comparison-results">${sorted.map(player => `<li>
        <strong><bdi>${esc(player.name)}</bdi></strong>
        <span>${n(player.score)} ${tr(player.score === 1 ? 'profile.pointOne' : 'profile.pointMany')} · ${tr('scored.correctCount', { count: n(player.correct), total: n(settings.rounds) })}</span>
        <span>${tr('scored.bestStreak', { count: n(player.bestStreak) })}</span>
        ${top && player.score === top ? `<span class="pill green">${tr('playlist.winner')}</span>` : ''}
      </li>`).join('')}</ul>
      <h3>${tr('compare.review')}</h3>
      ${outcomes.map(({ comparison, correct }, index) => `<details ${index === roundIndex ? 'open' : ''}>
        <summary>${tr('room.round', { current: n(index+1), total: n(settings.rounds) })} · ${tr('compare.solution', { direction: label(comparison.metric, correct) })}</summary>
        <div class="battle-choices">${card(comparison.reference, comparison.metric)}${card(comparison.candidate, comparison.metric)}</div>
      </details>`).join('')}
      <div class="actions">${rematch}</div>`;
  }

  return `<div class="round-top"><span>${tr('room.round', { current: n(roundIndex+1), total: n(settings.rounds) })}</span>
    <span id="timer" class="timer"></span></div>
    ${current ? `<h2>${tr(`compare.question.${current.metric}`)}</h2><p>${tr(`compare.scope.${current.metric}`)}</p>
      <div class="battle-choices">${card(current.reference, current.metric)}${card(current.candidate, current.metric)}</div>
      <div class="actions">${(['lower', 'higher'] as const).map(direction => `<button class="ghost comparison-answer ${own === direction ? 'selected' : ''}"
        data-battle-answer="${direction}" data-scored-round="${esc(room.match)}:${roundIndex}" aria-pressed="${own === direction}" ${own ? 'disabled' : ''}>${label(current.metric, direction)}</button>`).join('')}</div>
      <p class="minor" id="comparison-feedback" role="status" tabindex="-1">${tr('room.answers', { answered: n(answered), players: n(room.players.length) })}
      ${own ? tr('room.answerSaved') : ''}</p>` : latest ?
      `<h2>${tr(`compare.question.${latest.comparison.metric}`)}</h2>
      <div class="battle-choices">${card(latest.comparison.reference, latest.comparison.metric)}${card(latest.comparison.candidate, latest.comparison.metric)}</div>
      ${answer(latest)}` : ''}
    <div class="actions">${!current && host ? button('next', 'compare.next') : ''}${host ? button('abort', 'battle.cancel', 'ghost danger') : ''}</div>
    ${!current && !host ? `<p>${tr('room.waitNext')}</p>` : ''}`;
}
