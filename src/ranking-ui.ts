import type { rankingView } from './core/blind-ranking';
import type { MessageKey } from './i18n/de';

export type RankingRoom=ReturnType<typeof rankingView>;
type Tr=(key:MessageKey,values?:Record<string,string|number>)=>string;

export function rankingContent(r:RankingRoom,host:boolean,tr:Tr,n:(v:number)=>string,esc:(v:unknown)=>string){
  const b=r.ranking;
  const button=(action:string,key:MessageKey,kind='primary')=>
    `<button class="${kind}" data-battle-action="${action}">${tr(key)}</button>`;
  const track=(t:{title:string;artist:string})=>esc(t.title)+(t.artist?' · '+esc(t.artist):'');
  if(r.phase==='lobby')return `<h2>${tr('room.lobbyTitle')}</h2><p>${tr('rank.description')}</p>
    <form id="rank-settings"><div class="form-grid">
      <label>${tr('rank.count')}<input type="number" name="count" min="3" max="8" value="${b.settings.count}" required ${host?'':'disabled'}></label>
      <label>${tr('room.time')}<select name="seconds" ${host?'':'disabled'}>
        ${[30,60,90,120].map(v=>`<option value="${v}" ${v===b.settings.seconds?'selected':''}>${tr('room.seconds',{count:n(v)})}</option>`).join('')}
      </select></label>
      <label>${tr('rank.source')}<select name="source" ${host?'':'disabled'}>
        <option value="catalog">${tr('rank.catalog')}</option>
        <option value="links" ${b.settings.source==='links'?'selected':''}>${tr('rank.links')}</option>
      </select></label>
    </div>${host?`<button class="small ghost">${tr('room.saveSettings')}</button>`:''}</form>
    ${host?button('start','room.start'):`<p>${tr('room.waitHost')}</p>`}`;
  if(r.phase==='aborted')return `<h2>${tr('battle.aborted')}</h2><p>${tr('battle.abortedText')}</p>${host?button('rematch','room.backLobby'):''}`;
  if(r.phase==='submitting')return `<div class="round-top"><h2>${tr('battle.submitTitle')}</h2><span id="timer" class="timer"></span></div>
    <p>${tr('rank.submitted',{count:n(b.submitted),total:n(b.settings.count)})}</p>
    <form id="battle-entry"><label>${tr('rank.title')}<input name="title" maxlength="140" required></label>
      <label>${tr('battle.link')}<input name="video" type="url" maxlength="1500" autocomplete="off" required></label>
      <label class="check"><input type="checkbox" name="official" required>${tr('battle.confirmOfficial')}</label>
      <button class="primary">${tr('battle.add')}</button>
    </form>${host?button('abort','battle.cancel','ghost danger'):''}`;
  if(r.phase==='finished')return `<h2>${tr('rank.results')}</h2><p>${tr('rank.compareText')}</p>
    <div class="battle-choices">${r.players.map(player=>`<article class="battle-choice"><h3>${esc(player.name)}</h3>
      <ol>${Array.from({length:b.settings.count},(_,i)=>{
        const entry=b.comparisons.find(item=>item.positions.some(p=>p.id===player.id&&p.rank===i+1));
        return `<li>${entry?track(entry):tr('rank.unassigned')}</li>`;
      }).join('')}</ol></article>`).join('')}</div>
    ${r.players.length>1?`<h3>${tr('rank.differences')}</h3><ul class="battle-results">
      ${b.comparisons.map(c=>`<li><strong>${track(c)}</strong><span>${c.positions.filter(p=>p.rank!==null).length<2?tr('rank.noComparison'):
        c.spread===0?tr('rank.samePlace'):tr('rank.spread',{count:n(c.spread!)})}</span></li>`).join('')}</ul>`:''}
    ${host?button('rematch','room.backLobby'):''}`;
  const current=b.current;
  return `<div class="round-top"><span>${tr('room.round',{current:n(r.roundIndex+1),total:n(b.settings.count)})}</span><span class="timer" id="timer"></span></div>
    <h2>${track(b.tracks[r.roundIndex])}</h2>
    ${current?.external?`<a class="button small ghost" href="${esc(current.external)}" target="_blank" rel="noopener noreferrer">${tr(current.direct?'rank.listen':'rank.search')}</a>`:''}
    ${current?.direct&&!current.reported?`<button class="ghost small" data-battle-report="">${tr('battle.reportTitle')}</button>`:''}
    ${current?.reported?`<p>${tr('battle.hiddenLink')}</p>`:''}
    ${current?.needsReview?`<p role="status">${tr('battle.flagged')}</p>`:''}
    <p>${tr('rank.lockRule')}</p>
    <ol class="choices rank-slots">${Array.from({length:b.settings.count},(_,i)=>{
      const value=i+1,index=b.tracks.findIndex((_,idx)=>b.own[idx]===value),locked=b.own[r.roundIndex]!==undefined;
      return `<li>${index>=0?`<strong>${n(value)}. ${track(b.tracks[index])}</strong>`:
        `<button data-battle-answer="${value}" ${locked?'disabled':''}>${tr('rank.choose',{position:n(value)})}</button>`}</li>`;
    }).join('')}</ol>
    <p role="status" class="minor">${tr('room.answers',{answered:n(b.ready),players:n(r.players.length)})}</p>
    ${host?button('abort','battle.cancel','ghost danger'):''}`;
}
