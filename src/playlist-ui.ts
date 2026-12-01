import { playlistTimers, playlistTopics } from './core/game-options';
import type { playlistView } from './core/playlist-challenge';
import type { MessageKey } from './i18n/de';

export type PlaylistRoom = ReturnType<typeof playlistView>;
type Tr = (key: MessageKey, values?: Record<string, string | number>) => string;

export function playlistContent(r: PlaylistRoom, host: boolean, tr: Tr, n: (v: number) => string, esc: (v: unknown) => string) {
  const p = r.playlist, { settings } = p, ranked = settings.voting === 'ranked';
  const topic = settings.topic === 'custom' ? `<bdi lang="und">${esc(settings.custom)}</bdi>` : tr(`playlist.topic.${settings.topic}`);
  const button = (action: string, key: MessageKey, kind = 'primary') =>
    `<button class="${kind}" data-battle-action="${action}">${tr(key)}</button>`;
  const cancel = host ? button('abort', 'battle.cancel', 'ghost danger') : '';
  const rematch = host ? button('rematch', 'room.backLobby') : '';
  const timer = (key: MessageKey) =>
    `<div class="round-top"><h2>${tr(key)}</h2><span id="timer" class="timer"></span></div><p>${topic}</p>`;
  if (r.phase === 'lobby') {
    return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('playlist.description')}</p>
      ${host ? `<form id="playlist-settings"><div class="form-grid">
        <label>${tr('playlist.topic')}<select name="topic">
          ${playlistTopics.map(option => `<option value="${option}" ${option === settings.topic ? 'selected' : ''}>${tr(`playlist.topic.${option}`)}</option>`).join('')}
        </select></label>
        <label>${tr('playlist.voting')}<select name="voting">
          <option value="favorite">${tr('playlist.favorite')}</option>
          <option value="ranked" ${ranked ? 'selected' : ''}>${tr('playlist.ranked')}</option>
        </select></label>
        <label>${tr('playlist.time')}<select name="seconds">
          ${playlistTimers.map(seconds => `<option value="${seconds}" ${seconds === settings.seconds ? 'selected' : ''}>${tr('room.seconds', { count: n(seconds) })}</option>`).join('')}
        </select></label>
      </div><div id="playlist-custom" ${settings.topic === 'custom' ? '' : 'hidden'}>
        <label>${tr('playlist.topic.custom')}<input name="custom" value="${esc(settings.custom)}" minlength="3" maxlength="120" dir="auto"></label>
      </div><button class="ghost small">${tr('room.saveSettings')}</button></form>
      ${r.players.length >= p.minimum ? button('start', 'battle.open') : `<p role="status">${tr('playlist.needPlayers')}</p>`}` :
      `<p class="playlist-topic">${topic} · ${tr(ranked ? 'playlist.ranked' : 'playlist.favorite')}</p><p>${tr('room.waitHost')}</p>`}`;
  }
  if (r.phase === 'aborted') return `<h2>${tr('battle.aborted')}</h2><p>${tr('battle.abortedText')}</p>${rematch}`;
  if (r.phase === 'submitting') {
    return `${timer('battle.submitTitle')}
      <p role="status">${tr('playlist.submitted', { count: n(p.submitted), total: n(r.players.length) })}</p>
      ${p.ownSubmission ? `<p>${tr('playlist.entrySaved')}</p>` :
        `<form id="battle-entry">
          <label>${tr('rank.title')}<input name="title" maxlength="140" dir="auto" required></label>
          <label>${tr('battle.link')}<input name="video" type="url" maxlength="1500" autocomplete="off" required></label>
          <label class="check"><input type="checkbox" name="official" required>${tr('battle.confirmOfficial')}</label>
          <button class="primary">${tr('battle.add')}</button>
        </form>`}
      <div class="actions">${host && p.submitted >= p.minimum ? button('close-entries', 'battle.closeEntries') : ''}${cancel}</div>`;
  }
  if (r.phase === 'finished') {
    return `<h2>${tr('battle.results')}</h2><p class="playlist-topic">${topic}</p>
      ${p.results.some(entry => entry.winner) ? '' : `<p>${tr('battle.noVotes')}</p>`}
      <ol class="battle-results playlist-results">
        ${p.results.map(entry => `<li><strong><bdi lang="und">${esc(entry.title)}</bdi></strong>
          <span>${tr('playlist.submittedBy', { name: `<bdi>${esc(entry.owner.name)}</bdi>` })}</span>
          <span>${n(entry.score)} ${tr(entry.score === 1 ? 'profile.pointOne' : 'profile.pointMany')} ·
            ${tr(entry.votes === 1 ? 'playlist.voteOne' : 'playlist.voteMany', { count: n(entry.votes) })}</span>
          ${entry.winner ? `<span class="pill green">${tr('playlist.winner')}</span>` : ''}
        </li>`).join('')}
      </ol>${rematch}`;
  }
  const eligible = p.candidates.filter(entry => !entry.own && !entry.reported);
  return `${timer('playlist.voteTitle')}<p>${tr('playlist.voteText')}</p>
    <div class="battle-choices">
      ${p.candidates.map((entry, index) => {
        const name = `${tr('battle.song', { number: n(index + 1) })} · ${esc(entry.title)}`;
        return `<article class="battle-choice playlist-candidate" data-candidate="${entry.id}">
          <h3><bdi lang="und">${esc(entry.title)}</bdi></h3>
          ${entry.own ? `<p class="minor">${tr('playlist.ownSong')}</p>` : ''}
          ${entry.url ? `<a href="${esc(entry.url)}" class="button small ghost" target="_blank" rel="noopener noreferrer"
            aria-label="${tr('battle.openVideo', { song: name })}">${tr('rank.listen')}</a>
            <button class="small ghost" data-battle-report="${entry.id}" aria-label="${tr('battle.reportLink', { song: name })}">${tr('battle.reportTitle')}</button>` : ''}
          ${entry.reported ? `<p>${tr('battle.hiddenLink')}</p>` : ''}
          ${entry.needsReview ? `<p role="status">${tr('battle.flagged')}</p>` : ''}
        </article>`;
      }).join('')}
    </div>
    ${p.ownBallot ? `<p role="status">${tr(p.ownBallot.length ? 'playlist.ballotSaved' : 'playlist.skipped')}</p>` :
      `<form id="playlist-ballot"><p>${tr(ranked ? 'playlist.rankRule' : 'playlist.favoriteRule')}</p>
        ${eligible.length ? `<div class="form-grid">${Array.from({ length: Math.min(ranked ? 3 : 1, eligible.length) }, (_, index) =>
          `<label>${ranked ? tr('playlist.position', { rank: n(index + 1) }) : tr('playlist.favoriteChoice')}
            <select name="choice-${index}" ${index === 0 ? 'required' : ''}>
              <option value="">${tr('playlist.choose')}</option>
              ${eligible.map(entry => `<option value="${entry.id}">${esc(entry.title)}</option>`).join('')}
            </select>
          </label>`).join('')}</div>` : `<p>${tr('playlist.noChoices')}</p>`}
        <div class="actions">${eligible.length ? `<button class="primary">${tr('playlist.voteButton')}</button>` : ''}
          <button class="small ghost" type="button" id="playlist-abstain">${tr('playlist.abstain')}</button></div>
      </form>`}
    <p role="status" class="minor">${tr('playlist.voteCount', { answered: n(p.voted), players: n(r.players.length) })}</p>
    ${cancel}`;
}
