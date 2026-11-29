import type { MessageKey } from './i18n/de';
import type { battleView } from './core/song-battle';

export type BattleRoom = ReturnType<typeof battleView>;
type Translator = (key: MessageKey, values?: Record<string,string|number>) => string;

export function battleContent(r: BattleRoom,host: boolean,tr: Translator,num: (n:number)=>string) {
  const b=r.battle;
  const button=(action:string,label:MessageKey,kind='primary')=>
    `<button class="${kind}" data-battle-action="${action}">${tr(label)}</button>`;
  const song=(number:number)=>tr('battle.song',{number:num(number)});
  if(r.phase==='lobby')return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('battle.lobby')}</p>
    <form id="battle-settings"><div class="form-grid">
      <label>${tr('battle.format')}<select name="format" ${host?'':'disabled'}>
        <option value="duel">${tr('battle.duel')}</option>
        <option value="tournament" ${b.settings.format==='tournament'?'selected':''}>${tr('battle.tournament')}</option>
      </select></label>
      <label>${tr('battle.voteTime')}<select name="seconds" ${host?'':'disabled'}>
        ${[30,60,90,120].map(n=>`<option value="${n}" ${n===b.settings.seconds?'selected':''}>${tr('room.seconds',{count:num(n)})}</option>`).join('')}
      </select></label>
    </div>${host?`<button class="ghost small">${tr('room.saveSettings')}</button>`:''}</form>
    ${host?button('start','battle.open'):`<p>${tr('room.waitHost')}</p>`}`;
  if(r.phase==='aborted')return `<h2>${tr('battle.aborted')}</h2><p>${tr('battle.abortedText')}</p>${host?button('rematch','room.backLobby'):''}`;
  if(r.phase==='submitting')return `<div class="round-top"><h2>${tr('battle.submitTitle')}</h2><span class="timer" id="timer"></span></div>
    <p>${tr('battle.entryCount',{count:num(b.submitted),min:num(b.minimum),max:num(b.maximum)})}</p>
    ${b.mySubmissions<4?`<form id="battle-entry"><label>${tr('battle.link')}<input name="video" type="url" maxlength="1500" required autocomplete="off" placeholder="https://www.youtube.com/watch?v=…"></label>
      <label class="check"><input type="checkbox" name="official" required>${tr('battle.confirmOfficial')}</label>
      <button class="primary">${tr('battle.add')}</button></form>`:`<p>${tr('battle.entryLimit')}</p>`}
    <p class="minor">${tr('battle.myEntries',{count:num(b.mySubmissions)})}</p>
    ${host?`<div class="actions">${b.submitted>=b.minimum?button('close-entries','battle.closeEntries'):''}${button('abort','battle.cancel','ghost danger')}</div>`:''}`;
  const results=(entries:typeof b.outcomes)=>`<ol class="battle-results">${entries.map(result=>
    `<li><strong>${tr('battle.tally',{first:song(result.pair[0]),second:song(result.pair[1]),a:num(result.votes[0]),b:num(result.votes[1])})}</strong>
      <span>${result.draw?tr('battle.draw',{song:song(result.winners[0])}):result.winners.length===2?tr('battle.tie'):
        result.winners.length?tr('battle.won',{song:song(result.winners[0])}):tr('battle.noVotes')}</span></li>`).join('')}</ol>`;
  if(r.phase==='finished')return `<h2>${tr('battle.results')}</h2>
    <p>${b.champions.length?tr('battle.champions',{songs:b.champions.map(song).join(' · ')}):tr('battle.noVotes')}</p>
    ${results(b.outcomes)}<p class="minor">${tr('room.savedResults')}</p>${host?button('rematch','room.backLobby'):''}`;
  const voteOpen=r.phase==='voting';
  return `<div class="round-top"><h2>${tr('battle.duelNumber',{number:num(r.roundIndex+1)})}</h2><span class="timer" id="timer"></span></div>
    <p>${tr(voteOpen?'battle.voteText':'battle.roundResult')}</p>
    <div class="battle-choices">${b.choices.map(choice=>{
      const label=song(choice.number);
      return `<article class="battle-choice"><h3>${label}</h3>
        ${choice.url?`<a class="button ghost" href="${choice.url}" target="_blank" rel="noopener noreferrer">${tr('battle.openVideo',{song:label})}</a>`:
          `<p>${tr('battle.hiddenLink')}</p>`}
        ${choice.needsReview?`<p role="status">${tr('battle.flagged')}</p>`:''}
        ${voteOpen?`<button class="primary" data-battle-answer="${choice.number}" ${b.myVote||choice.reported?'disabled':''}>${tr(b.myVote===choice.number?'battle.votedFor':'battle.voteFor',{song:label})}</button>`:''}
        ${choice.reported?'':`<button class="ghost small" data-battle-report="${choice.number}">${tr('battle.reportLink',{song:label})}</button>`}</article>`;
    }).join('')}</div>
    ${voteOpen?`<p class="minor" role="status">${tr('room.answers',{answered:num(b.voted),players:num(r.players.length)})} ${b.myVote?tr('room.answerSaved'):''}</p>`:
      results(b.outcomes.slice(-1))}
    ${host?`<div class="actions">${voteOpen?'':button('next','room.next')}${button('abort','battle.cancel','ghost danger')}</div>`:voteOpen?'':`<p>${tr('room.waitNext')}</p>`}`;
}
