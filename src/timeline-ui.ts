import { timelineDifficulty, timelineLengths, timelinePeriods } from './core/game-options';
import type { timelineView } from './core/music-timeline';
import type { TimelineRelease } from './core/timeline-releases';
import { date, type Locale } from './i18n';
import type { MessageKey } from './i18n/de';

export type TimelineRoom = ReturnType<typeof timelineView>;
type Tr = (key: MessageKey, values?: Record<string, string | number>) => string;

export function timelineContent(r: TimelineRoom, host: boolean, locale: Locale, tr: Tr, n: (v: number) => string, esc: (v: unknown) => string) {
  const timeline = r.timeline, { settings, current, outcomes, board, playerResults, anchor } = timeline;
  const button = (action: string, key: MessageKey, kind = 'primary') =>
    `<button class="${kind}" data-battle-action="${action}">${tr(key)}</button>`;
  const rematch = host ? button('rematch', 'room.backLobby') : '';
  const stop = host ? button('abort', 'battle.cancel', 'ghost danger') : '';
  const subject = (release: Pick<TimelineRelease, 'title' | 'artist'>) =>
    `<bdi lang="und">${esc(release.title)}</bdi> · <bdi lang="und">${esc(release.artist)}</bdi>`;
  const published = (release: TimelineRelease) =>
    `<time datetime="${release.date}">${date(locale, release.date, { dateStyle: 'long', timeZone: 'UTC' })}</time> · ${tr(`timeline.market.${release.market}`)}`;
  const evidence = (release: TimelineRelease) =>
    `<a href="${esc(release.source)}" rel="noopener noreferrer" target="_blank" class="button small ghost">${tr('timeline.source')}</a>`;
  const feedback = ({ own }: TimelineRoom['timeline']['outcomes'][number]) =>
    own?.correct ? tr('timeline.awarded', { points: n(own.points), streak: n(own.streak) }) :
      tr(own?.slot != null ? 'timeline.incorrect' : 'timeline.timedOut');
  if (r.phase === 'lobby') {
    return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('timeline.description')}</p><p>${tr('timeline.rule')}</p>
      ${host ? `<form id="timeline-settings"><div class="form-grid">
        <label>${tr('timeline.period')}<select name="period">${timelinePeriods.map(period =>
          `<option value="${period}" ${period === settings.period ? 'selected' : ''}>${tr(`timeline.period.${period}`)}</option>`).join('')}</select></label>
        <label>${tr('timeline.difficulty')}<select name="difficulty">${timelineDifficulty.map(difficulty =>
          `<option value="${difficulty}" ${difficulty === settings.difficulty ? 'selected' : ''}>${tr(`timeline.difficulty.${difficulty}`)}</option>`).join('')}</select></label>
        <label>${tr('room.rounds')}<select name="rounds">${timelineLengths.map(rounds =>
          `<option value="${rounds}" ${rounds === settings.rounds ? 'selected' : ''}>${n(rounds)}</option>`).join('')}</select></label>
      </div><button class="small ghost">${tr('room.saveSettings')}</button></form>
      ${button('start', 'room.start')}` :
      `<p>${tr(`timeline.period.${settings.period}`)} · ${tr(`timeline.difficulty.${settings.difficulty}`)}</p><p>${tr('room.waitHost')}</p>`}`;
  }
  if (r.phase === 'aborted') return `<h2>${tr('battle.aborted')}</h2><p>${tr('timeline.aborted')}</p>${rematch}`;

  const completed = r.phase === 'finished';
  const voting = r.phase === 'voting', latest = outcomes.at(-1), locked = timeline.ownSlot !== undefined;
  const slot = (index: number) => {
    const before = board[index - 1], after = board[index];
    const label = before && after ? tr('timeline.between', { before: esc(before.title), after: esc(after.title) }) :
      before ? tr('timeline.after', { title: esc(before.title) }) : tr('timeline.before', { title: esc(after.title) });
    return `<button class="ghost timeline-slot ${timeline.ownSlot === index ? 'selected' : ''}" data-battle-answer="${index}" data-timeline-round="${esc(r.match)}:${r.roundIndex}" ${locked ? 'disabled' : ''}>${label}</button>`;
  };
  const boardHTML = `<h3>${tr('timeline.board')}</h3><ol class="timeline-board">
    ${board.map((release, index) => `<li>${voting ? slot(index) : ''}
      <article><strong>${subject(release)}</strong><span>${published(release)}</span></article>
    </li>`).join('')}
  </ol>${voting && board.length ? slot(board.length) : ''}`;

  if (completed) {
    const sorted = [...playerResults].sort((a, b) => b.score - a.score), top = sorted[0]?.score ?? 0;
    return `<h2 id="timeline-feedback" tabindex="-1">${tr('battle.results')}</h2>${top ? '' : `<p>${tr('timeline.noCorrect')}</p>`}
      ${latest ? `<p>${subject(latest.release)} · ${published(latest.release)}. ${feedback(latest)}</p>` : ''}
      <ul class="battle-results timeline-results">${sorted.map(player => `<li>
        <strong><bdi>${esc(player.name)}</bdi></strong>
        <span>${n(player.score)} ${tr(player.score === 1 ? 'profile.pointOne' : 'profile.pointMany')} · ${tr('timeline.correctCount', { count: n(player.correct), total: n(settings.rounds) })}</span>
        <span>${tr('timeline.bestStreak', { count: n(player.bestStreak) })}</span>
        ${top && player.score === top ? `<span class="pill green">${tr('playlist.winner')}</span>` : ''}
      </li>`).join('')}</ul>
      ${boardHTML}<details><summary>${tr('timeline.allDates')}</summary>
        <ul class="battle-results timeline-results">${anchor ? `<li><strong>${subject(anchor)}</strong><span>${published(anchor)} · ${tr('timeline.anchor')}</span>${evidence(anchor)}</li>` : ''}
          ${outcomes.map(item => `<li><strong>${subject(item.release)}</strong><span>${published(item.release)}</span>
            <span>${feedback(item)}</span>${evidence(item.release)}</li>`).join('')}</ul>
      </details><div class="actions">${rematch}</div>`;
  }
  return `<div class="round-top"><span>${tr('room.round', { current: n(r.roundIndex+1), total: n(settings.rounds) })}</span>
    <span id="timer" class="timer"></span></div>
    ${current ? `<h2>${subject(current)}</h2><p>${tr('timeline.place', { market: tr(`timeline.market.${current.market}`) })}</p>` : ''}
    ${!voting && latest ? `<div class="reveal"><h2>${subject(latest.release)}</h2>
      <p>${published(latest.release)} · ${tr('timeline.original')}</p>
      <p role="status" id="timeline-feedback" tabindex="-1">${feedback(latest)}</p>
      ${evidence(latest.release)}</div>` : ''}
    ${boardHTML}
    ${voting ? `<p class="minor" role="status" id="timeline-feedback" tabindex="-1">${tr('room.answers', { answered: n(timeline.answered), players: n(r.players.length) })}
      ${locked ? tr('room.answerSaved') : ''}</p>` : ''}
    <div class="actions">${!voting && host ? button('next', 'timeline.next') : ''}${stop}</div>
    ${!voting && !host ? `<p>${tr('room.waitNext')}</p>` : ''}`;
}
