import { connectionVariants, scoredDifficulty } from './core/game-options';
import type { connectionsView } from './core/music-connections';
import type { Locale } from './i18n';
import type { MessageKey } from './i18n/de';

export type ConnectionRoom = ReturnType<typeof connectionsView>;
type Tr = (key: MessageKey, values?: Record<string, string | number>) => string;

export function connectionsContent(room: ConnectionRoom, host: boolean, locale: Locale, tr: Tr, n: (v: number) => string, esc: (v: unknown) => string) {
  const { settings, puzzle, own, completed } = room.connections;
  const button = (action: string, key: MessageKey, kind = 'primary') =>
    `<button class="${kind}" data-battle-action="${action}">${tr(key)}</button>`;
  if (room.phase === 'lobby') {
    return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('connections.description')}</p><p>${tr('connections.rules')}</p>
      ${host ? `<form id="connections-settings"><div class="form-grid">
        <label>${tr('connections.variant')}<select name="variant">${connectionVariants.map(variant =>
          `<option value="${variant}" ${variant === settings.variant ? 'selected' : ''}>${tr(`connections.${variant}`)}</option>`).join('')}</select></label>
        <label>${tr('scored.difficulty')}<select name="difficulty">${scoredDifficulty.map(difficulty =>
          `<option value="${difficulty}" ${difficulty === settings.difficulty ? 'selected' : ''}>${tr(`connections.${difficulty}`)}</option>`).join('')}</select></label>
      </div><button class="small ghost">${tr('room.saveSettings')}</button></form>${button('start', 'room.start')}` :
      `<p>${tr(`connections.${settings.variant}`)} · ${tr(`connections.${settings.difficulty}`)}</p><p>${tr('room.waitHost')}</p>`}`;
  }
  const rematch = host ? button('rematch', 'room.backLobby') : '';
  if (!puzzle) return `<h2>${tr('battle.aborted')}</h2>${rematch}`;
  const sources = (links: readonly string[]) => `<div class="actions">${links.map((url, index) =>
    `<a class="button small ghost" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${tr('connections.source', { number: n(index + 1) })}</a>`).join('')}</div>`;
  const termList = (terms: readonly string[]) => `<ul class="connection-terms">${terms.map(term =>
    `<li><bdi>${esc(term)}</bdi></li>`).join('')}</ul>`;
  if (room.phase === 'finished') {
    const players = [...room.players].sort((a, b) => b.score - a.score), top = players[0]?.score ?? 0;
    const solution = puzzle.variant === 'link' && puzzle.solution ? `<div class="reveal">
      <h3>${esc(puzzle.solution[locale].answer)}</h3><p>${esc(puzzle.solution[locale].reason)}</p>${sources(puzzle.solution.sources)}</div>` :
      puzzle.variant === 'groups' && puzzle.solution ? puzzle.solution.map(group => `<article class="connection-group">
        <h3>${esc(group.copy[locale].label)}</h3>${termList(group.terms.map(term => term[locale]))}
        <p>${esc(group.copy[locale].reason)}</p>${sources(group.sources)}</article>`).join('') : '';
    return `<h2 id="connections-final" tabindex="-1">${tr('battle.results')}</h2><ul class="battle-results">
      ${players.map(player => `<li><strong><bdi>${esc(player.name)}</bdi></strong>
        <span>${n(player.score)} ${tr(player.score === 1 ? 'profile.pointOne' : 'profile.pointMany')}</span>
        ${top && player.score === top ? `<span class="pill green">${tr('playlist.winner')}</span>` : ''}</li>`).join('')}</ul>
      <h3>${tr('connections.solution')}</h3><p>${esc(puzzle.prompt[locale])}</p>
      ${puzzle.variant === 'link' ? termList(puzzle.terms) : ''}${solution}<div class="actions">${rematch}</div>`;
  }

  const feedback = own.done ? tr('connections.wait') : own.last ? tr(own.last === 'correct' ? 'connections.hit' : 'connections.miss') : '';
  const selection = puzzle.variant === 'link' ? `${termList(puzzle.terms)}
    ${puzzle.hint ? `<p class="info">${esc(puzzle.hint[locale])}</p>` : ''}
    ${own.done ? '' : `<div class="choices" aria-label="${tr('connections.choose')}">${puzzle.choices.map(({ id, label, tried }) =>
      `<button data-battle-answer="${id}" ${tried ? 'disabled' : ''}>${esc(label[locale])}</button>`).join('')}</div>`}` :
    `${puzzle.solved.length ? `<h3>${tr('connections.solved')}</h3>${puzzle.solved.map(group =>
      `<article class="connection-group"><strong>${esc(group.label[locale])}</strong>
        ${termList(group.terms.map(term => term[locale]))}</article>`).join('')}` : ''}
    ${puzzle.hint.map(({ label, example }) => `<p class="info">${esc(tr('connections.hintExample', {
      term: example[locale], group: label[locale],
    }))}</p>`).join('')}
    ${own.done ? termList(puzzle.terms.map(term => term.label[locale])) :
      `<form id="connections-answer" data-turn="${room.code}:${room.match}:${own.tries}:${puzzle.terms.length}"><fieldset>
        <legend>${tr('connections.select')}</legend>
        <div class="connection-picks">${puzzle.terms.map(({ id, label }) => `<label class="connection-pick">
          <input type="checkbox" name="terms" value="${id}"><bdi>${esc(label[locale])}</bdi></label>`).join('')}</div>
        </fieldset><p id="connections-selection" role="status">${tr('connections.selected', { count: n(0) })}</p>
        <button class="primary" disabled>${tr('connections.check')}</button></form>`}`;
  return `<div class="round-top"><span>${tr(`connections.${puzzle.variant}`)}</span><span id="timer" class="timer"></span></div>
    <h2>${esc(puzzle.prompt[locale])}</h2>
    <p class="minor">${tr('connections.tries', { count: n(own.tries) })} · ${tr('connections.progress', {
      done: n(completed), players: n(room.players.length),
    })}</p>
    <p id="connections-feedback" role="status" tabindex="-1" ${feedback ? '' : 'hidden'}>${feedback}</p>
    ${selection}<div class="actions">${!own.done && own.hints ? button('hint', 'connections.hint', 'ghost') : ''}
      ${own.done ? '' : button('pass', 'connections.pass', 'ghost')}${host ? button('abort', 'battle.cancel', 'ghost danger') : ''}</div>`;
}
