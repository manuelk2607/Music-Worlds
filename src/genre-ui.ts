import type { GenreQuestion, GenreRole } from './core/genre-cards';
import type { detectiveView } from './core/genre-detective';
import { genreLengths, scoredDifficulty } from './core/game-options';
import { genreTypes, type GenreId } from './core/genre-options';
import type { Locale } from './i18n';
import type { MessageKey } from './i18n/de';

export type GenreRoom = ReturnType<typeof detectiveView>;
type Tr = (key: MessageKey, values?: Record<string, string | number>) => string;

export function genreContent(room: GenreRoom, host: boolean, locale: Locale, tr: Tr, n: (v: number) => string, esc: (v: unknown) => string) {
  const { settings, current, outcomes, own, answered, sample, sampleBlocked } = room.detective;
  const button = (action: string, key: MessageKey, kind = 'primary') =>
    `<button class="${kind}" data-battle-action="${action}">${tr(key)}</button>`;
  const rematch = host ? button('rematch','room.backLobby') : '';
  const name = (id: GenreId) => tr(`genre.option.${id}`);
  const heading = ({ artist, song }: Pick<GenreQuestion,'artist'|'song'>) =>
    `<h2><bdi lang="und">${esc(song ?? artist)}</bdi></h2>${song ? `<p><bdi lang="und">${esc(artist)}</bdi></p>` : ''}`;
  if (room.phase === 'lobby') {
    return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('genre.description')}</p><p>${tr('genre.rule')}</p>
      ${host ? `<form id="genre-settings"><div class="form-grid">
        <label>${tr('scored.difficulty')}<select name="difficulty">${scoredDifficulty.map(mode =>
          `<option value="${mode}" ${mode === settings.difficulty ? 'selected' : ''}>${tr(`genre.difficulty.${mode}`)}</option>`).join('')}</select></label>
        <label>${tr('room.rounds')}<select name="rounds">${genreLengths.map(rounds =>
          `<option value="${rounds}" ${rounds === settings.rounds ? 'selected' : ''}>${n(rounds)}</option>`).join('')}</select></label>
      </div><button class="small ghost">${tr('room.saveSettings')}</button></form>${button('start','room.start')}` :
      `<p>${tr(`genre.difficulty.${settings.difficulty}`)}</p><p>${tr('room.waitHost')}</p>`}`;
  }
  if (room.phase === 'aborted') return `<h2>${tr('battle.aborted')}</h2>${rematch}`;

  const details = (outcome: typeof outcomes[number]) => {
    const { card, own, available, reason } = outcome;
    const groups: GenreRole[] = ['main','subgenre','influence','ambiguous'];
    return `<p>${esc(reason[locale])}</p>
      <p class="genre-score" role="status">${own ? tr('genre.scored',{ points:n(own.points), total:n(available) }) :
        tr('genre.noAnswer')}</p>
      ${own?.breakdown.length ? `<ul class="genre-breakdown">${own.breakdown.map(pick =>
        `<li>${name(pick.genre)} · ${tr(`genre.role.${pick.role}`)} · ${pick.points>0?'+':''}${n(pick.points)}</li>`).join('')}</ul>` : ''}
      <dl class="genre-categories">${groups.map(role => {
        const labels = card.options.filter(option=>option.role===role).map(option=>name(option.genre));
        return labels.length ? `<dt>${tr(`genre.role.${role}`)}</dt><dd>${labels.join(', ')}</dd>` : '';
      }).join('')}</dl>
      <div class="actions">${card.sources.map((link,index)=>`<a href="${esc(link)}" target="_blank" rel="noopener noreferrer" class="button small ghost">${tr('genre.source',{ index:n(index+1) })}</a>`).join('')}
        <button class="small ghost" data-genre-report="${esc(card.id)}">${tr('genre.report')}</button></div>`;
  };
  if (room.phase === 'finished') {
    const players = [...room.players].sort((a,b)=>b.score-a.score), max = players[0]?.score ?? 0;
    return `<h2>${tr('battle.results')}</h2><ul class="battle-results genre-results">
      ${players.map(player=>`<li><strong><bdi>${esc(player.name)}</bdi></strong>
        <span>${n(player.score)} ${tr(player.score===1?'profile.pointOne':'profile.pointMany')}</span>
        ${max&&player.score===max?`<span class="pill green">${tr('playlist.winner')}</span>`:''}</li>`).join('')}</ul>
      <h3>${tr('genre.review')}</h3>${outcomes.map((item,index)=>`<details data-genre-card="${esc(item.card.id)}" ${index===room.roundIndex?'open':''}>
        <summary><bdi lang="und">${esc(item.card.song??item.card.artist)}</bdi></summary>${details(item)}</details>`).join('')}
      <div class="actions">${rematch}</div>`;
  }
  const last = outcomes.at(-1), roundIndex = room.roundIndex;
  return `<div class="round-top"><span>${tr('room.round',{current:n(roundIndex+1),total:n(settings.rounds)})}</span>
    <span id="timer" class="timer"></span></div>
    ${current ? `${heading(current)}<p>${tr(current.song?'genre.songPrompt':'genre.artistPrompt')}</p>
      ${current.features?`<p>${esc(current.features[locale])}</p>`:''}
      ${current.song ? sample ? `<div class="actions">
        <a class="button small ghost" target="_blank" rel="noopener noreferrer" href="${esc(sample.url)}">${tr('genre.openSample')}</a>
        <button class="ghost small" data-battle-report="${esc(sample.id)}">${tr('genre.reportSample')}</button></div>` :
        sampleBlocked ? `<p class="minor">${tr('genre.sampleRemoved')}</p>` :
        `<details id="genre-sample"><summary>${tr('genre.addSample')}</summary><form id="battle-entry">
          <label>${tr('battle.link')}<input name="video" type="url" required maxlength="1500" placeholder="https://youtu.be/…"></label>
          <label class="check"><input name="official" type="checkbox" required>${tr('genre.confirmSample')}</label>
          <button class="small ghost">${tr('genre.shareSample')}</button>
        </form></details>` : ''}
      <form id="genre-answer" data-turn="${esc(room.match)}:${roundIndex}">
        <fieldset ${own?'disabled':''}>
          <legend>${tr('genre.pick')}</legend>
          <div class="genre-picks">${current.options.map(id=>`<label class="genre-pick"><input name="genre" type="checkbox"
            value="${id}" ${own?.includes(id)?'checked':''}>${name(id)}</label>`).join('')}</div>
        </fieldset>
        <button class="primary" ${own?'disabled':''}>${tr('room.answer')}</button>
      </form>
      <p class="minor" role="status">${tr('room.answers',{answered:n(answered),players:n(room.players.length)})}
      ${own ? tr('room.answerSaved') : tr('genre.penalty',{points:n(current.penalty)})}</p>
      <details class="genre-guide"><summary>${tr('genre.guide')}</summary><dl class="genre-categories">
        ${current.options.map(id=>`<dt>${name(id)} · ${tr(`genre.type.${genreTypes[id]}`)}</dt>
          <dd>${tr(`genre.trait.${id}`)}</dd>`).join('')}</dl></details>` : last ? `${heading(last.card)}${details(last)}` : ''}
    <div class="actions">${!current&&host?button('next','genre.next'):''}${host?button('abort','battle.cancel','ghost danger'):''}</div>
    ${!current&&!host?`<p>${tr('room.waitNext')}</p>`:''}`;
}
