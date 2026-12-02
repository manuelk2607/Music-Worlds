import { jeopardySizes, jeopardyTimers } from './core/game-options';
import type { jeopardyView } from './core/music-jeopardy';
import type { Locale } from './i18n';
import type { MessageKey } from './i18n/de';

export type JeopardyRoom = ReturnType<typeof jeopardyView>;
type Tr = (key: MessageKey, values?: Record<string, string | number>) => string;

export function jeopardyContent(room: JeopardyRoom, host: boolean, locale: Locale, tr: Tr, n: (v: number) => string, esc: (v: unknown) => string) {
  const { settings, board, active, teams, outcomes, canPlay, current } = room.jeopardy;
  const button = (action: string, key: MessageKey, kind = 'primary') =>
    `<button class="${kind}" data-battle-action="${action}" data-jeopardy-focus="${action}">${tr(key)}</button>`;
  const timer = (seconds: number) => seconds ? tr('room.seconds', { count: n(seconds) }) : tr('jeopardy.untimed');
  if (room.phase === 'lobby') {
    return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('jeopardy.description')}</p><p>${tr('jeopardy.rules')}</p>
      ${host ? `<form id="jeopardy-settings"><div class="form-grid">
        <label>${tr('jeopardy.categories')}<select name="categories">${jeopardySizes.map(size =>
          `<option value="${size}" ${size === settings.categories ? 'selected' : ''}>${n(size)}</option>`).join('')}</select></label>
        <label>${tr('jeopardy.timer')}<select name="seconds">${jeopardyTimers.map(seconds =>
          `<option value="${seconds}" ${seconds === settings.seconds ? 'selected' : ''}>${timer(seconds)}</option>`).join('')}</select></label>
      </div><button class="small ghost">${tr('room.saveSettings')}</button></form>${button('start', 'room.start')}` :
      `<p>${tr('jeopardy.categories')} · ${n(settings.categories)} · ${timer(settings.seconds)}</p><p>${tr('room.waitHost')}</p>`}`;
  }
  const rematch = host ? button('rematch', 'room.backLobby') : '';
  if (room.phase === 'aborted') return `<h2 id="jeopardy-stage" tabindex="-1">${tr('battle.aborted')}</h2>${rematch}`;

  const teamName = (index: number) => teams.length > 1 ? tr('jeopardy.team', { number: n(index + 1) }) : tr('jeopardy.solo');
  const score = (points: number) => tr('jeopardy.score', { count: n(points) });
  const scoreboard = `<ul class="jeopardy-scores" aria-label="${tr('jeopardy.teams')}">${teams
    .map((team, index) => team.members.length ? `<li><strong>${teamName(index)}</strong><span>${score(team.score)}</span>
      <small>${room.players.filter(player => team.members.includes(player.id))
        .map(player => `<bdi>${esc(player.name)}</bdi>`).join(', ')}</small></li>` : '').join('')}</ul>`;
  const detail = (outcome: typeof outcomes[number]) => {
    const copy = outcome.copy[locale];
    return `<div class="reveal"><strong>${tr('jeopardy.solution')} · ${esc(copy.solution)}</strong>
      <p>${esc(copy.reason)}</p><a class="button small ghost" target="_blank" rel="noopener noreferrer"
        href="${esc(outcome.source)}">${tr('jeopardy.source')}</a></div>`;
  };
  const abort = host ? button('abort', 'battle.cancel', 'ghost danger') : '';
  if (room.phase === 'finished') {
    const best = Math.max(...teams.filter(team => team.members.length).map(team => team.score));
    const winners = teams.flatMap((team, index) => team.members.length && team.score === best ? [index] : []);
    const result = best <= 0 ? tr('jeopardy.noWinner') : teams.length === 1 ? score(best) :
      winners.length > 1 ? tr('jeopardy.tie') : tr('jeopardy.win', { team: teamName(winners[0]) });
    return `<h2 id="jeopardy-stage" tabindex="-1">${tr('battle.results')}</h2><p role="status">${result}</p>${scoreboard}
      <h3>${tr('jeopardy.history')}</h3>${outcomes.map((item, index) =>
        `<details data-jeopardy-review="${index}" ${index === room.roundIndex ? 'open' : ''}>
          <summary>${esc(item.copy[locale].prompt)} · ${tr(`jeopardy.${item.result}`)}</summary>${detail(item)}</details>`).join('')}
      <div class="actions">${rematch}</div>`;
  }
  if (current) {
    const answers = current.format === 'choice' ? `<div class="choices">${current.choices.map(({ id, label }) =>
      `<button data-battle-answer="${id}" data-jeopardy-focus="${id}">${esc(label[locale])}</button>`).join('')}</div>` :
      `<form id="jeopardy-answer" data-turn="${room.code}:${room.match}:${room.roundIndex}">
        <label>${tr('jeopardy.typeAnswer')}<input name="answer" data-jeopardy-focus="text" required maxlength="180" autocomplete="off"></label>
        <button class="primary" data-jeopardy-focus="submit">${tr('room.answer')}</button></form>`;
    return `<div class="round-top"><span>${tr(`jeopardy.category.${current.category}`)} · ${score(current.points)}</span>
      ${current.deadline === null ? '' : '<span class="timer" id="timer"></span>'}</div>
      <h2 id="jeopardy-stage" tabindex="-1">${esc(current.prompt[locale])}</h2>
      ${canPlay ? answers : `<p>${tr('jeopardy.answering', { team: teamName(active) })}</p>`}
      <div class="actions">${canPlay ? button('pass', 'jeopardy.pass', 'ghost') : ''}${abort}</div>${scoreboard}`;
  }
  if (room.phase === 'reveal') {
    const outcome = outcomes.at(-1)!;
    return `<div class="round-top"><span>${teamName(outcome.team)}</span>
      <span>${outcome.points ? tr('jeopardy.award', { count: n(outcome.points) }) : score(0)}</span></div>
      <h2 id="jeopardy-stage" tabindex="-1">${tr(`jeopardy.${outcome.result}`)}</h2>
      <p>${esc(outcome.copy[locale].prompt)}</p>${detail(outcome)}${scoreboard}
      <div class="actions">${host ? button('next', 'jeopardy.next') : `<p>${tr('room.waitNext')}</p>`}${abort}</div>`;
  }
  return `<h2 id="jeopardy-stage" tabindex="-1">${tr('jeopardy.board')}</h2>
    <p role="status">${canPlay ? tr('jeopardy.pick') : tr('jeopardy.picking', { team: teamName(active) })}</p>
    <div class="jeopardy-board">${board.map(({ category, tiles }) => {
      const name = tr(`jeopardy.category.${category}`);
      return `<section class="jeopardy-column"><h3>${name}</h3><div>${tiles.map(({ points, used }) =>
        `<button class="ghost" data-jeopardy-category="${category}" data-jeopardy-points="${points}"
          data-jeopardy-focus="${category}-${points}" aria-label="${esc(tr('jeopardy.tile', { category: name, points: n(points) }) +
            (used ? ' · ' + tr('jeopardy.used') : ''))}" ${used || !canPlay ? 'disabled' : ''}>${n(points)}${used ? ' ✓' : ''}</button>`).join('')}</div></section>`;
    }).join('')}</div>${scoreboard}<div class="actions">${abort}</div>`;
}
