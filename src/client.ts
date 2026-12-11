import { battleContent, type BattleRoom } from './battle-ui';
import { rankingContent, type RankingRoom } from './ranking-ui';
import { playlistContent, type PlaylistRoom } from './playlist-ui';
import { genreContent, type GenreRoom } from './genre-ui';
import { jeopardyContent, type JeopardyRoom } from './jeopardy-ui';
import { connectionsContent, type ConnectionRoom } from './connections-ui';
import { comparisonContent, type ComparisonRoom } from './comparison-ui';
import { timelineContent, type TimelineRoom } from './timeline-ui';
import { gameModes, type GameMode } from './core/game-options';
import {date as formatDate,isMessageKey,localeFrom,localePath,number as formatNumber,preferredLocale,t,worldsHubHome,type Locale} from './i18n';
import {rememberWorldsReturn,takeWorldsReturn} from './worlds-return';
type Data=Record<string,any>;
const main=document.querySelector<HTMLElement>('main')!,dialog=document.querySelector<HTMLDialogElement>('#dialog')!;
const landingIndexing=document.querySelector<HTMLMetaElement>('meta[name=mw-index-root]')?.content==='true';
document.querySelector('.skip')?.addEventListener('click',event=>{event.preventDefault();main.focus();});
let me:Data|null=null,catalog:Data={songs:[],genres:[],available:0},own:Data[]=[],room:Data|null=null,adminToken='',editing:Data|null=null;
let poll:ReturnType<typeof setTimeout>|undefined,pollErrors=0,offset=0,routeGeneration=0;
const gameNames={ 'song-battle':'game.name', 'blind-ranking':'rank.name', 'playlist-challenge':'playlist.name', 'music-timeline':'timeline.name', 'higher-or-lower':'compare.name', 'genre-detective':'genre.name', 'music-jeopardy':'jeopardy.name', 'music-connections':'connections.name' } as const;
const roomForms='#playlist-ballot, #playlist-settings, #timeline-settings, #comparison-settings, #genre-settings, #jeopardy-settings, #connections-settings';
let helpState={key:'',hintOpen:false,hintSeen:false,albumOpen:false};
let worlds:{enabled:boolean;authenticated?:boolean;csrf?:string;legacyGuest?:boolean;guestLink?:boolean;existingGuest?:boolean;guestMigrationPending?:boolean}={enabled:false};
const usesWorldsLogin=()=>worlds.enabled||!worlds.legacyGuest;
const storedLocale=localStorage.getItem('mw-language');
let locale:Locale=storedLocale?localeFrom(storedLocale):(['/spiele','/ueber'].includes(location.pathname)?'de':location.pathname.startsWith('/en')?'en':preferredLocale(navigator.languages?.length?navigator.languages:[navigator.language]));
let languageChange=Promise.resolve();
let manualLocale:Locale|undefined;
const tr=(key:Parameters<typeof t>[1],values:Record<string,string|number>={})=>t(locale,key,values);
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const $=<T extends HTMLElement>(selector:string,root:ParentNode=document)=>root.querySelector<T>(selector)!;
const statusName=():Data=>({pending:tr('status.pending'),approved:tr('status.approved'),blocked:tr('status.blocked'),withdrawn:tr('status.withdrawn')});
function notice(message:string){const n=$('#notice');n.textContent=message;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),6500);}
async function api(path:string,method='GET',data?:unknown,admin=false):Promise<any>{
  const r=await fetch('/api'+path,{method,headers:{'X-MW-Language':locale,...(data?{'Content-Type':'application/json'}:{}),...(admin?{Authorization:`Bearer ${adminToken}`}:{})},body:data?JSON.stringify(data):undefined});
  const result=await r.json() as Data;if(!r.ok)throw Object.assign(new Error(result.error||tr('error.connection')),{status:r.status,code:result.code});return result;
}
function buttons(html:string){return `<div class="actions">${html}</div>`;}
function pageTitle(kicker:string,title:string,description:string){return `<div class="page-title"><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${description}</p></div>`;}
function modal(title:string,content:string){dialog.innerHTML=`<button class="close ghost" data-close aria-label="${esc(tr('dialog.close'))}">×</button><h2>${esc(title)}</h2>${content}`;dialog.showModal();$('[data-close]',dialog).onclick=()=>dialog.close();}
function worldsLoginHref(reauth=false){return '/auth/start?'+new URLSearchParams({next:localePath('/',locale)+'#profil',ui_locales:locale,...(reauth?{reauth:'1'}:{})});}
async function signInWithWorlds(reauth=false){location.assign(worldsLoginHref(reauth));}
function resumeWorldsReturn(){
 if(location.hash!=='#profil'||me?.source!=='worlds')return false;
 try{
  const fragment=takeWorldsReturn(sessionStorage);
  if(!fragment)return false;
  history.replaceState(null,'',localePath('/',locale)+fragment);
  return true;
 }catch{return false;}
}
async function reviewGuestProfile(){
 const staged=await api('/worlds/link/prepare','POST',{csrf:worlds.csrf});
 modal(tr('worlds.reviewGuest'),`<p>${tr('worlds.linkText')}</p>
  <p>Worlds Hub <strong>${esc(staged.worldsEmail)}</strong></p>
  <p>${tr('worlds.guestLabel')} <strong>${esc(staged.guestName)}</strong></p>
  <button class="primary" id="confirm-guest-link">${tr('worlds.confirmGuest')}</button>`);
 const confirm=$<HTMLButtonElement>('#confirm-guest-link',dialog);
 confirm.onclick=()=>void run(async()=>{
  confirm.disabled=true;
  try{
   await api('/worlds/link/confirm','POST',{csrf:worlds.csrf,proof:staged.proof});
   location.reload();
  }catch(error){dialog.close();throw error;}
 });
}
async function signOutOfWorlds(){
 const response=await fetch('/auth/logout?locale='+locale,{method:'POST',body:new URLSearchParams({csrf:worlds.csrf??''})});
 if(!response.ok)throw new Error(tr('error.worldsUnavailable'));
 try{takeWorldsReturn(sessionStorage);}catch{/* The tab may block storage. */}
 localStorage.removeItem('mw-room');
 location.assign(localePath('/',locale)+'#profil');
 location.reload();
}
async function ensureMe():Promise<boolean>{
  if(me)return true;
  if(usesWorldsLogin()&&(!worlds.authenticated||worlds.existingGuest||worlds.guestMigrationPending)){
    try{rememberWorldsReturn(sessionStorage,location.hash||'#spielen');}catch{/* The tab may block storage. */}
  }
  if(usesWorldsLogin()&&!worlds.authenticated){location.assign(worldsLoginHref());return false;}
  if(worlds.existingGuest||worlds.guestMigrationPending){location.hash='profil';return false;}
  return new Promise(resolve=>{
    const central=!!worlds.authenticated;
    modal(tr(central?'worlds.create':'session.title'),`<p>${tr(central?'worlds.createText':'session.text')}</p><form id="name-form"><label>${tr('session.name')}<input name="name" maxlength="40" required autocomplete="nickname" placeholder="${tr('session.placeholder')}"></label><button class="primary">${tr(central?'worlds.create':'session.start')}</button><p class="minor">${tr('session.noPassword')} <a href="#rechte">${tr('session.privacy')}</a></p></form>`);
    dialog.addEventListener('close',()=>resolve(!!me),{once:true});
    $('#name-form',dialog).onsubmit=async e=>{e.preventDefault();const name=String(new FormData(e.target as HTMLFormElement).get('name'));
      await run(async()=>{me=await api(central?'/worlds/profile':'/session','POST',
       {name,theme:'dark',language:locale,...(central?{csrf:worlds.csrf}:{})});dialog.close();});};
  });
}
async function run(fn:()=>Promise<unknown>){try{await fn();}catch(e){const message=(e as Error).message;notice(isMessageKey(message)?tr(message):message);}}
function shell(){
  document.documentElement.lang=locale;document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(e=>{const key=e.dataset.i18n!;if(isMessageKey(key))e.textContent=tr(key);});
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach(e=>{const key=e.dataset.i18nAria!;if(isMessageKey(key))e.setAttribute('aria-label',tr(key));});
  document.querySelector('nav')?.setAttribute('aria-label',tr('nav.label'));document.querySelector('.language-switch')?.setAttribute('aria-label',tr('language.switch'));
  document.querySelectorAll<HTMLButtonElement>('[data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===locale)));
  document.querySelectorAll<HTMLAnchorElement>('[data-local-page]').forEach(a=>a.href=localePath(a.dataset.localPage==='games'?'/spiele':'/ueber',locale));
  document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach(a=>a.href=localePath('/',locale)+'#'+a.dataset.nav);
  document.querySelectorAll<HTMLAnchorElement>('a.brand').forEach(a=>a.href=localePath('/',locale)+'#spielen');
  document.querySelectorAll<HTMLAnchorElement>('.hub-link').forEach(a=>a.href=worldsHubHome(locale));
  const canonical=document.querySelector<HTMLLinkElement>('link[rel=canonical]');if(canonical)canonical.href=location.origin+localePath(location.pathname,locale);
}
function formKey(form:HTMLFormElement){
  return form.id||(form.dataset.review&&`review:${form.dataset.review}:${form.dataset.revision}`);
}
function restoreFormDraft(before:HTMLFormElement,after:HTMLFormElement){
  const selector='input, select, textarea';
  type Control=HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement;
  const original=Array.from(before.querySelectorAll<Control>(selector));
  after.querySelectorAll<Control>(selector).forEach(field=>{
    const name=field.name||field.id;
    if(!name||(after.id==='profile-form'&&name==='language')||field.type==='file')return;
    const former=original.find(control=>(control.name||control.id)===name&&control.type===field.type);
    if(!former)return;
    if(field instanceof HTMLInputElement&&former instanceof HTMLInputElement&&
      (field.type==='checkbox'||field.type==='radio')){
      if(former.checked!==former.defaultChecked)field.checked=former.checked;
    }else if(field instanceof HTMLSelectElement&&former instanceof HTMLSelectElement){
      if(former.selectedOptions[0]?.defaultSelected||!Array.from(field.options).some(option=>option.value===former.value))return;
      if(former.selectedIndex!==0||Array.from(former.options).some(option=>option.defaultSelected))field.value=former.value;
    }else if((former instanceof HTMLInputElement||former instanceof HTMLTextAreaElement)&&former.value!==former.defaultValue){
      field.value=former.value;
    }
  });
}
function selectLanguage(next:Locale){
  const change=languageChange.then(()=>applyLanguage(next));
  languageChange=change.catch(()=>{});
  return change;
}
async function applyLanguage(next:Locale){
  if(next!==locale)await renderLanguage(next);
  if(me&&me.language!==next){
    await api('/me/language','PATCH',{language:next});
    me.language=next;
  }
}
async function renderLanguage(next:Locale){
  const currentPage=location.hash;
  const previousForms=new Map(Array.from(main.querySelectorAll('form')).map(form=>[formKey(form),form]));
  locale=next;
  localStorage.setItem('mw-language',locale);
  history.replaceState(null,'',localePath(location.pathname,locale)+currentPage);
  shell();
  if(room&&currentPage==='#raum/'+room.code){
    document.title=tr('title.room');renderRoom();
  }else await route();
  if(locale===next&&location.hash===currentPage){
    main.querySelectorAll('form').forEach(form=>{
      const key=formKey(form),before=key&&previousForms.get(key);
      if(before&&before!==form&&(!room||currentPage!=='#raum/'+room.code||
        ['battle-settings','rank-settings','answer-form'].includes(form.id)))restoreFormDraft(before,form);
    });
    main.querySelector('#query')?.dispatchEvent(new Event('input'));
  }
}
function home(){
  main.innerHTML=`<section class="hero"><div><div class="eyebrow">${tr('home.kicker')}</div><h1>${tr('home.title')}</h1><p>${tr('home.text')}</p>${buttons(`<button class="primary" data-create>${tr('home.create')} <span>↗</span></button><button class="ghost" data-join>${tr('home.join')}</button>`)}<div class="micro">${tr('home.micro')}</div></div><div class="art" aria-hidden="true"><div class="art-label">MUSIC WORLDS — VOL. 01</div><div class="big-type">PRESS<br>PLAY.</div><div class="record"></div><span class="art-arrow">↗</span><div class="art-caption">${tr('home.artCaption')}</div></div></section>
    <div class="ticker"><span><b>01</b> &nbsp; ${tr('nav.play')}</span><span>✦</span><span><b>02</b> &nbsp; ${tr('nav.discover')}</span><span>✦</span><span><b>03</b> &nbsp; ${tr('nav.contribute')}</span><span>✦</span><span>${tr('home.ticker')}</span></div>
    <section><div class="section-head"><div><h2>${tr('home.next')}</h2><p>${tr('home.many')}</p></div><span class="pill">VOL. 01</span></div><article class="game-card"><div class="game-visual" aria-hidden="true"><div class="wave">${'<i></i>'.repeat(11)}</div><span>SONG BATTLE</span></div><div class="game-body"><span class="pill green">${tr('home.now')}</span><span class="pill">${tr('home.multi')}</span><h3>${tr('game.name')}</h3><p>${tr('home.gameText')}</p><div class="game-bottom"><small>${tr('home.point')}</small><button class="primary" data-create>${tr('home.start')}</button></div></div></article>
    <article class="panel ranking-card"><h3>${tr('rank.name')}</h3><p>${tr('rank.description')}</p><button class="primary" data-create="blind-ranking">${tr('rank.start')}</button></article>
    <article class="panel ranking-card"><h3>${tr('playlist.name')}</h3><p>${tr('playlist.description')}</p><button class="primary" data-create="playlist-challenge">${tr('playlist.start')}</button></article>
    <article class="panel ranking-card"><h3>${tr('timeline.name')}</h3><p>${tr('timeline.description')}</p><button class="primary" data-create="music-timeline">${tr('timeline.start')}</button></article>
    <article class="panel ranking-card"><h3>${tr('compare.name')}</h3><p>${tr('compare.description')}</p><button class="primary" data-create="higher-or-lower">${tr('compare.start')}</button></article>
    <article class="panel ranking-card"><h3>${tr('genre.name')}</h3><p>${tr('genre.description')}</p><button class="primary" data-create="genre-detective">${tr('genre.start')}</button></article>
    <article class="panel ranking-card"><h3>${tr('jeopardy.name')}</h3><p>${tr('jeopardy.description')}</p><button class="primary" data-create="music-jeopardy">${tr('jeopardy.start')}</button></article>
    <article class="panel ranking-card"><h3>${tr('connections.name')}</h3><p>${tr('connections.description')}</p><button class="primary" data-create="music-connections">${tr('connections.start')}</button></article></section>
    <section><div class="section-head"><h2>${tr('home.easy')}</h2></div><div class="grid"><article class="panel"><div class="step">${tr('home.step1')}</div><h3>${tr('home.codeTitle')}</h3><p>${tr('home.codeText')}</p></article><article class="panel"><div class="step">${tr('home.step2')}</div><h3>${tr('home.knowledge')}</h3><p>${tr('home.answerText')}</p></article><article class="panel"><div class="step">${tr('home.step3')}</div><h3>${tr('home.sound')}</h3><p>${tr('home.contributeText')}</p><a class="button ghost small" href="#beitragen">${tr('home.contribute')}</a></article></div></section>`;
  document.querySelectorAll<HTMLElement>('[data-create]').forEach(b=>b.onclick=()=>run(()=>create(gameModes.find(mode=>mode===b.dataset.create)??gameModes[0])));document.querySelectorAll<HTMLElement>('[data-join]').forEach(b=>b.onclick=joinDialog);
}
async function create(mode:GameMode){if(!await ensureMe())return;room=await api('/rooms','POST',{mode});localStorage.setItem('mw-room',room!.code);location.hash=`raum/${room!.code}`;}
function joinDialog(){modal(tr('join.title'),`<p>${tr('join.text')}</p><form id="join-form"><label>${tr('join.code')}<input name="code" maxlength="8" minlength="8" pattern="[A-Za-z2-9]{8}" required placeholder="ABCD2345" autocapitalize="characters" autocomplete="off"></label><button class="primary">${tr('join.button')}</button></form>`);
  $('#join-form',dialog).onsubmit=e=>{e.preventDefault();const code=String(new FormData(e.target as HTMLFormElement).get('code')).trim().toUpperCase();dialog.close();location.hash=`raum/${code}`;};}
function songDetail(song:Data){
  modal(song.title,`<p lang="${esc(song.language||'und')}">${esc(song.artists.join(', '))}</p><div class="info">${esc(song.album||tr('song.single'))} · ${song.year?formatNumber(locale,song.year):tr('song.yearUnknown')} · ${esc(song.genre)}</div><p>${tr('song.detailText')}</p><a class="button primary" target="_blank" rel="noopener noreferrer" href="${esc(song.source)}">${tr('common.source')}</a><p class="minor">${tr('song.externalTerms')}</p>`);
}
function discover(){
  main.innerHTML=pageTitle(tr('discover.kicker'),tr('discover.title'),tr('discover.text'))+
    `<form id="search" class="toolbar"><label>${tr('discover.search')}<input id="query" type="search" placeholder="${tr('discover.placeholder')}"></label><label>${tr('discover.genre')}<select id="genre"><option value="">${tr('discover.allGenres')}</option>${catalog.genres.map((g:string)=>`<option>${esc(g)}</option>`).join('')}</select></label></form><div class="toolbar"><button class="small ghost" data-collection="">${tr('discover.allSongs')}</button><button class="small ghost" data-collection="Pop">${tr('discover.pop')}</button><button class="small ghost" data-collection="Rock">${tr('discover.rock')}</button><button class="small ghost" data-collection="Electronic">${tr('discover.electronic')}</button></div><p class="minor" id="song-count"></p><div id="songs"></div>`;
  const render=()=>{const q=$<HTMLInputElement>('#query').value.toLocaleLowerCase(),g=$<HTMLSelectElement>('#genre').value;
    const songs=catalog.songs.filter((s:Data)=>(!g||s.genre===g)&&[s.title,...s.artists,s.album,s.genre].join(' ').toLocaleLowerCase().includes(q));
    $('#song-count').textContent=tr('discover.count',{songs:formatNumber(locale,songs.length),artists:formatNumber(locale,new Set(songs.flatMap((s:Data)=>s.artists)).size),albums:formatNumber(locale,new Set(songs.map((s:Data)=>s.album).filter(Boolean)).size)});
    $('#songs').innerHTML=songs.length?songs.map((s:Data)=>`<button class="catalog-row" data-song="${esc(s.id)}"><span class="album" aria-hidden="true">♪</span><span lang="${esc(s.language||'und')}"><h3>${esc(s.title)}</h3><p>${esc(s.artists.join(', '))} · ${esc(s.album||tr('song.single'))}</p></span><span class="meta">${esc(s.genre)} · ${s.year?formatNumber(locale,s.year):'–'} &nbsp; ↗</span></button>`).join(''):`<div class="empty">${tr('discover.empty')}</div>`;
    document.querySelectorAll<HTMLElement>('[data-song]').forEach(b=>b.onclick=()=>songDetail(songs.find((s:Data)=>s.id===b.dataset.song)));};
  $('#search').onsubmit=e=>e.preventDefault();$('#query').oninput=render;$('#genre').onchange=render;
  document.querySelectorAll<HTMLElement>('[data-collection]').forEach(b=>b.onclick=()=>{$<HTMLSelectElement>('#genre').value=b.dataset.collection!;render();});render();
}
function field(label:string,name:string,value='',opts=''){return `<label>${esc(label)}<input name="${name}" value="${esc(value)}" ${opts}></label>`;}
async function contribute(){
  if(!me){main.innerHTML=pageTitle(tr('contribute.guestKicker'),tr('contribute.guestTitle'),tr('contribute.guestText'))+`<button class="primary" id="begin">${tr(worlds.authenticated?'worlds.create':usesWorldsLogin()?'worlds.signIn':'contribute.createProfile')}</button>`;$('#begin').onclick=()=>run(async()=>{if(await ensureMe())await contribute();});return;}
  own=(await api('/contributions')).contributions;renderContribution();
}
function renderContribution(){
  const c=editing?.body;
  const song=c?.song;
  main.innerHTML=pageTitle(tr('contribute.kicker'),editing?tr('contribute.editTitle'):tr('contribute.title'),tr('contribute.text'))+
    `<div class="split"><form class="panel" id="contribute-form">
      <h3>${editing?tr('contribute.edit'):tr('contribute.new')}</h3><div class="form-grid">
      ${field(tr('contribute.songTitle'),'title',song?.title,'required maxlength="180"')}
      ${field(tr('contribute.artists'),'artists',song?.artists.join(', '),'required maxlength="800"')}
      ${field(tr('contribute.album'),'album',song?.album,'maxlength="180"')}
      ${field(tr('contribute.year'),'year',song?.year,'type="number" min="1000" max="'+(new Date().getFullYear()+1)+'"')}
      ${field(tr('discover.genre'),'genre',song?.genre,'required maxlength="60"')}
      ${field(tr('contribute.language'),'language',song?.language,'maxlength="30"')}
      ${field(tr('contribute.mbid'),'mbid',song?.musicbrainzId,'maxlength="36"')}
      </div>${field(tr('contribute.songSource'),'source',song?.source,'type="url" required maxlength="1500"')}
      <p class="minor">${tr('catalog.metadataSource')}</p>
      <div class="info">${tr('contribute.private')}</div>${buttons(`<button class="primary">${editing?tr('contribute.submitEdit'):tr('contribute.submit')}</button>${editing?`<button type="button" id="cancel-edit" class="ghost">${tr('common.cancel')}</button>`:''}`)}</form>
    <aside><div class="panel"><h3>${tr('contribute.mine')}</h3>
      ${own.length?own.map(o=>`<article class="contribution">
      <span class="pill ${o.status==='approved'?'green':''}">${statusName()[o.status]}</span>
      <div lang="${esc(o.body.song.language||'und')}"><h3>${esc(o.body.song.title)}</h3><p>${esc(o.body.song.artists.join(', '))}</p></div>
      ${o.body.kind==='metadata'?'':`<small>${tr('catalog.archived')}</small><p lang="${esc(o.body.song.language||'und')}">${esc(o.body.prompt)}</p>`}
      ${o.review?.reason?`<p>${tr('contribute.review',{reason:esc(o.review.reason)})}${o.review.reviewedAt?` · ${formatDate(locale,o.review.reviewedAt)}`:''}</p>`:''}
      <div class="actions">${o.body.kind==='metadata'?`<button class="small ghost" data-edit="${o.id}">${tr('common.edit')}</button>`:''}
      ${o.status!=='withdrawn'?`<button class="small danger ghost" data-withdraw="${o.id}">${tr('common.withdraw')}</button>`:''}</div></article>`).join(''):`<p>${tr('contribute.empty')}</p>`}</div></aside></div>`;
  $('#contribute-form').onsubmit=e=>{
    e.preventDefault();
    const fd=new FormData(e.target as HTMLFormElement),s=(k:string)=>String(fd.get(k)||'').trim();
    const data={kind:'metadata',song:{title:s('title'),artists:s('artists').split(',').map(x=>x.trim()).filter(Boolean),
      album:s('album'),year:s('year')?Number(s('year')):undefined,genre:s('genre'),language:s('language'),
      source:s('source'),musicbrainzId:s('mbid')||undefined}};
    void run(async()=>{await api(editing?'/contributions/'+editing.id:'/contributions',editing?'PATCH':'POST',
      editing?{revision:editing.revision,body:data}:data);editing=null;notice(tr('contribute.sent'));await contribute();});
  };
  document.querySelectorAll<HTMLElement>('[data-edit]').forEach(b=>b.onclick=()=>{editing=own.find(o=>o.id===b.dataset.edit)!;renderContribution();window.scrollTo({top:0});});
  document.querySelectorAll<HTMLElement>('[data-withdraw]').forEach(b=>b.onclick=()=>{const o=own.find(o=>o.id===b.dataset.withdraw)!;modal(tr('contribute.withdrawTitle'),`<p>${tr('contribute.withdrawText')}</p><button class="danger" id="confirm-withdraw">${tr('common.withdraw')}</button>`);$('#confirm-withdraw').onclick=()=>run(async()=>{await api('/contributions/'+o.id,'DELETE',{revision:o.revision});dialog.close();await contribute();});});
  if(editing)$('#cancel-edit').onclick=()=>{editing=null;renderContribution();};
}
async function profile(){
  if(!me){
    const central=!!worlds.authenticated;
    const worldsLogin=usesWorldsLogin();
    const existing=worlds.existingGuest===true||worlds.guestMigrationPending===true;
    const existingText=worlds.guestMigrationPending&&!worlds.guestLink?'worlds.findGuest':'worlds.existingGuestText';
    main.innerHTML=pageTitle(tr('profile.kicker'),tr(existing?'worlds.existingGuestTitle':central?'worlds.create':worldsLogin?'worlds.signInTitle':'profile.guestTitle'),tr(existing?existingText:central?'worlds.createText':worldsLogin?'worlds.signInText':'profile.guestText'))+
     buttons(`${existing?'':worldsLogin&&!central?`<a class="button primary" id="begin" href="${worldsLoginHref()}">${tr('worlds.signIn')}</a>`:`<button class="primary" id="begin">${tr(central?'worlds.create':'contribute.createProfile')}</button>`}
      ${worlds.enabled&&central?`<button class="ghost" id="worlds-action">${tr('worlds.signOut')}</button>`:''}
      ${worlds.guestLink?`<button class="ghost" id="review-guest">${tr('worlds.reviewGuest')}</button>
       <button class="ghost" id="renew-worlds">${tr('worlds.renew')}</button>`:''}`);
    if(!existing&&(!worldsLogin||central))$('#begin').onclick=()=>run(async()=>{
      if(await ensureMe()){if(resumeWorldsReturn())await route();else await profile();}
    });
    if(worlds.enabled&&central)$('#worlds-action').onclick=()=>run(signOutOfWorlds);
    if(worlds.guestLink){
     $('#review-guest').onclick=()=>run(reviewGuestProfile);
     $('#renew-worlds').onclick=()=>run(()=>signInWithWorlds(true));
    }
    return;
  }
  me=await api('/me');document.documentElement.dataset.theme=me!.theme;
  const board=await api('/leaderboard'),s=me!.stats;
  const stats:[string,unknown][]=[[tr('profile.points'),formatNumber(locale,s.points)],[tr('profile.games'),formatNumber(locale,s.games)],[tr('profile.wins'),formatNumber(locale,s.wins)],[tr('battle.profilePoints'),formatNumber(locale,s.battlePoints)]];
  if(s.rankingGames)stats.push([tr('rank.profileGames'),formatNumber(locale,s.rankingGames)]);
  if(s.playlistGames)stats.push([tr('playlist.profileGames'),formatNumber(locale,s.playlistGames)],
    [tr('playlist.profilePoints'),formatNumber(locale,s.playlistPoints)]);
  if(s.timelineGames)stats.push([tr('timeline.profileGames'),formatNumber(locale,s.timelineGames)],
    [tr('timeline.profilePoints'),formatNumber(locale,s.timelinePoints)]);
  if(s.comparisonGames)stats.push([tr('compare.profileGames'),formatNumber(locale,s.comparisonGames)],
    [tr('compare.profilePoints'),formatNumber(locale,s.comparisonPoints)]);
  if(s.genreGames)stats.push([tr('genre.profileGames'),formatNumber(locale,s.genreGames)],
    [tr('genre.profilePoints'),formatNumber(locale,s.genrePoints)]);
  if(s.jeopardyGames)stats.push([tr('jeopardy.profileGames'),formatNumber(locale,s.jeopardyGames)],
    [tr('jeopardy.profilePoints'),formatNumber(locale,s.jeopardyPoints)]);
  if(s.connectionGames)stats.push([tr('connections.profileGames'),formatNumber(locale,s.connectionGames)],
    [tr('connections.profilePoints'),formatNumber(locale,s.connectionPoints)]);
  if(s.quizRounds)stats.push([tr('profile.correct'),formatNumber(locale,s.quizPoints/s.quizRounds,{style:'percent',maximumFractionDigits:0})]);
  main.innerHTML=pageTitle(tr('profile.kicker'),tr('profile.hello',{name:esc(me!.name)}),tr('profile.text'))+`<div class="stats">${stats.map(([l,v])=>`<div class="panel"><div class="stat">${v}</div><p>${l}</p></div>`).join('')}</div><div class="split"><div class="panel"><h3>${tr('profile.board')}</h3>${board.players.length?board.players.map((p:Data,i:number)=>`<div class="leader"><span>${formatNumber(locale,i+1)}. &nbsp; ${esc(p.name)}<br><small>${formatNumber(locale,p.games)} ${tr(p.games===1?'profile.gameOne':'profile.gameMany')}</small></span><b>${formatNumber(locale,p.points)} ${tr(p.points===1?'profile.pointOne':'profile.pointMany')}</b></div>`).join(''):`<p>${tr('profile.first')}</p>`}</div><aside><form class="panel" id="profile-form"><h3>${tr('profile.settings')}</h3>${field(tr('session.name'),'name',me!.name,'required maxlength="40"')}<label>${tr('profile.appearance')}<select name="theme"><option value="dark">${tr('profile.dark')}</option><option value="light" ${me!.theme==='light'?'selected':''}>${tr('profile.light')}</option></select></label><label>${tr('profile.language')}<select name="language"><option value="de" lang="de" ${locale==='de'?'selected':''}>Deutsch (DE)</option><option value="en" lang="en" ${locale==='en'?'selected':''}>English (EN)</option></select></label><button class="primary">${tr('common.save')}</button></form><div class="panel"><h3>${tr('profile.achievements')}</h3>${me!.achievements.length?me!.achievements.map((a:string)=>`<span class="pill green">✦ ${tr(a==='first_session'?'achievement.first_session':'achievement.ten_titles')}</span>`).join(''):`<p>${tr('profile.noAchievement')}</p>`}</div><div class="info"><b>${tr('profile.hubTitle')}</b><br>${tr('profile.hubText')}</div><button id="logout" class="ghost danger">${tr('profile.logout')}</button></aside></div>`;
  $('#profile-form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target as HTMLFormElement);void run(async()=>{const next=localeFrom(d.get('language'));if(next!==locale)await selectLanguage(next);me=await api('/me','PATCH',{name:d.get('name'),theme:d.get('theme'),language:next});await profile();notice(tr('profile.saved'));});};
  const deleteButton=document.createElement('button');deleteButton.className='ghost danger';deleteButton.textContent=tr('profile.delete');$('#logout').after(deleteButton);
  if(usesWorldsLogin()){
   const hubInfo=main.querySelector('aside .info');
   if(me!.source==='worlds'){
    if(hubInfo)hubInfo.textContent=tr('worlds.active');
    $('#logout').textContent=tr('worlds.signOut');
   }else if(hubInfo){
    const button=document.createElement('a');
    button.className='button ghost';button.textContent=tr('worlds.signIn');button.href=worldsLoginHref();
    hubInfo.replaceChildren(button);
   }
  }
  deleteButton.onclick=()=>{modal(tr('profile.deleteTitle'),`<p>${tr('profile.deleteText')}</p><form id="delete-profile"><label>${tr('profile.deleteConfirm')}<input name="confirm" pattern="DELETE" required autocomplete="off"></label><button class="danger">${tr('profile.deleteButton')}</button></form>`);$('#delete-profile').onsubmit=e=>{e.preventDefault();void run(async()=>{await api('/me','DELETE',{confirm:new FormData(e.target as HTMLFormElement).get('confirm')});me=null;room=null;localStorage.removeItem('mw-room');dialog.close();location.hash='spielen';notice(tr('profile.deleted'));});};};
  $('#logout').onclick=()=>{const central=me?.source==='worlds';modal(tr(central?'worlds.signOut':'profile.logoutTitle'),`<p>${tr(central?'worlds.signOutText':'profile.logoutText')}</p><button id="confirm-logout" class="danger">${tr(central?'worlds.signOut':'profile.logout')}</button>`);$('#confirm-logout').onclick=()=>run(async()=>{if(central){await signOutOfWorlds();return;}await api('/logout','POST',{});me=null;room=null;localStorage.removeItem('mw-room');dialog.close();location.hash='spielen';});};
}
function playerList(){return `<ul class="players">${room!.players.map((p:Data)=>`<li><span class="avatar">${esc(p.name[0].toUpperCase())}</span><span>${esc(p.name)} ${p.id===me!.id?`(${tr('room.you')})`:''}${p.id===room!.host?' ♛':''}</span><b>${formatNumber(locale,p.score)}</b></li>`).join('')}</ul>`;}
async function action(action:string,extra:Data={}){
  if(!room)return;
  const from=room;
  const send=(version:number)=>api('/rooms/'+from.code+'/action','POST',{version,action,match:from.match,round:from.roundIndex,...extra});
  let updated;
  try{updated=await send(from.version);}
  catch(e){
    const conflict=e as {status?:number;code?:string};
    if(conflict.status!==409)throw e;
    await refreshRoom(true);
    const sameStage=room?.code===from.code&&room.match===from.match&&room.roundIndex===from.roundIndex&&room.phase===from.phase;
    if(conflict.code!=='error.roomChanged'||!sameStage||!['submit','answer','report-link','pick','pass','hint'].includes(action))throw e;
    updated=await send(room.version);
  }
  if(room?.code!==from.code||location.hash!=='#raum/'+from.code)return;
  if(action==='leave'){room=null;localStorage.removeItem('mw-room');location.hash='spielen';return true;}
  if(updated.version>=room.version){room=updated;renderRoom();}
  return true;
}
function renderRoom(){
  if(!room||!me)return;
  const r=room,host=r.host===me.id,round=r.round,finished=r.phase==='finished';
  if(gameModes.some(mode=>mode===r.mode)){
    const entryForm=main.querySelector<HTMLFormElement>('#battle-entry');
    const draft=entryForm?new FormData(entryForm):null;
    const focused=entryForm?.contains(document.activeElement)?(document.activeElement as HTMLInputElement).name:null;
    const number=(n:number)=>formatNumber(locale,n);
    const previousForm=main.querySelector<HTMLFormElement>(roomForms);
    const previousDraft=previousForm?new FormData(previousForm):null;
    const previousFocus=previousForm?.contains(document.activeElement)?
      (document.activeElement as HTMLInputElement|HTMLSelectElement).name:null;
    const scoredControl=document.activeElement instanceof HTMLElement&&main.contains(document.activeElement)?
      document.activeElement.dataset.scoredRound:null;
    const scoredAnswer=(document.activeElement as HTMLElement|null)?.dataset?.battleAnswer;
    const mode=r.mode as GameMode;
    const previousGenre=main.querySelector<HTMLFormElement>('#genre-answer');
    const genreDraft=previousGenre?new FormData(previousGenre).getAll('genre'):[];
    const genreFocus=previousGenre?.contains(document.activeElement)?(document.activeElement as HTMLInputElement):null;
    const sampleOpen=main.querySelector<HTMLDetailsElement>('#genre-sample')?.open;
    const guideOpen=main.querySelector<HTMLDetailsElement>('.genre-guide')?.open;
    const genreReviews=new Map(Array.from(main.querySelectorAll<HTMLDetailsElement>('[data-genre-card]'))
      .map(detail=>[detail.dataset.genreCard,detail.open]));
    const previousJeopardy=main.querySelector<HTMLFormElement>('#jeopardy-answer');
    const jeopardyInput=previousJeopardy?.querySelector<HTMLInputElement>('[name=answer]');
    const jeopardyFocus=(document.activeElement as HTMLElement|null)?.dataset?.jeopardyFocus;
    const jeopardyReviews=new Map(Array.from(main.querySelectorAll<HTMLDetailsElement>('[data-jeopardy-review]'))
      .map(detail=>[detail.dataset.jeopardyReview,detail.open]));
    const previousConnections=main.querySelector<HTMLFormElement>('#connections-answer');
    const connectionPicks=previousConnections?new FormData(previousConnections).getAll('terms'):[];
    const connectionFocus=previousConnections?.contains(document.activeElement)?document.activeElement:null;
    const content=mode==='song-battle'?battleContent(r as BattleRoom,host,tr,number):
      mode==='blind-ranking'?rankingContent(r as RankingRoom,host,tr,number,esc):
      mode==='playlist-challenge'?playlistContent(r as PlaylistRoom,host,tr,number,esc):
      mode==='music-timeline'?timelineContent(r as TimelineRoom,host,locale,tr,number,esc):
      mode==='higher-or-lower'?comparisonContent(r as ComparisonRoom,host,locale,tr,number,esc):
      mode==='genre-detective'?genreContent(r as GenreRoom,host,locale,tr,number,esc):
      mode==='music-jeopardy'?jeopardyContent(r as JeopardyRoom,host,locale,tr,number,esc):
      connectionsContent(r as ConnectionRoom,host,locale,tr,number,esc);
    renderRoomShell(r,content,tr(gameNames[mode]));
    const form=main.querySelector<HTMLFormElement>('#battle-entry');
    if(form){
      const video=$<HTMLInputElement>('[name=video]',form),official=$<HTMLInputElement>('[name=official]',form);
      if(draft){video.value=String(draft.get('video')||'');official.checked=draft.has('official');}
      const title=form.querySelector<HTMLInputElement>('[name=title]');
      if(title&&draft)title.value=String(draft.get('title')||'');
      if(focused==='video'||focused==='official'||focused==='title')form.querySelector<HTMLInputElement>(`[name=${focused}]`)?.focus({preventScroll:true});
      form.onsubmit=e=>{e.preventDefault();const data={video:video.value,official:official.checked,...(title?{title:title.value}:{})};
        void run(async()=>{if(await action('submit',data)){const updated=main.querySelector<HTMLFormElement>('#battle-entry');updated?.reset();}});};
    }
    const settings=main.querySelector<HTMLFormElement>('#battle-settings');
    if(settings&&host)settings.onsubmit=e=>{e.preventDefault();const f=new FormData(settings);
      void run(()=>action('settings',{battleSettings:{format:f.get('format'),seconds:Number(f.get('seconds'))}}));};
    const rankSettings=main.querySelector<HTMLFormElement>('#rank-settings');
    if(rankSettings&&host)rankSettings.onsubmit=e=>{e.preventDefault();const f=new FormData(rankSettings);
      void run(()=>action('settings',{rankSettings:{source:f.get('source'),count:Number(f.get('count')),seconds:Number(f.get('seconds'))}}));};
    bindRoomForm(previousForm?.id,previousDraft,previousFocus);
    if(mode==='genre-detective'){
      const answer=main.querySelector<HTMLFormElement>('#genre-answer');
      if(answer&&previousGenre?.dataset.turn===answer.dataset.turn){
        if(!r.detective.own)answer.querySelectorAll<HTMLInputElement>('[name=genre]').forEach(box=>{
          box.checked=genreDraft.includes(box.value);
          if(box.value===genreFocus?.value)box.focus({preventScroll:true});
        });
        const sample=main.querySelector<HTMLDetailsElement>('#genre-sample');
        if(sample)sample.open=Boolean(sampleOpen);
        const guide=main.querySelector<HTMLDetailsElement>('.genre-guide');
        if(guide)guide.open=Boolean(guideOpen);
      }
      if(answer)answer.onsubmit=e=>{
        e.preventDefault();
        void run(()=>action('answer',{genres:new FormData(answer).getAll('genre')}));
      };
      main.querySelectorAll<HTMLDetailsElement>('[data-genre-card]').forEach(detail=>{
        if(genreReviews.has(detail.dataset.genreCard))detail.open=Boolean(genreReviews.get(detail.dataset.genreCard));
      });
      main.querySelectorAll<HTMLButtonElement>('[data-genre-report]').forEach(button=>{
        button.onclick=()=>genreReportDialog(r.code,button.dataset.genreReport!);
      });
    }
    if(mode==='music-jeopardy'){
      const answer=main.querySelector<HTMLFormElement>('#jeopardy-answer');
      if(answer){
        const field=$<HTMLInputElement>('[name=answer]',answer);
        if(jeopardyInput&&previousJeopardy?.dataset.turn===answer.dataset.turn){
          field.value=jeopardyInput.value;
          if(jeopardyFocus==='text'){
            field.focus({preventScroll:true});
            field.setSelectionRange(jeopardyInput.selectionStart,jeopardyInput.selectionEnd);
          }
        }
        answer.onsubmit=e=>{e.preventDefault();void run(()=>action('answer',{answer:field.value}));};
      }
      const controls=Array.from(main.querySelectorAll<HTMLButtonElement>('button[data-jeopardy-focus]'));
      if(jeopardyFocus&&jeopardyFocus!=='text'){
        const retained=controls.find(button=>button.dataset.jeopardyFocus===jeopardyFocus&&!button.disabled);
        (retained??main.querySelector<HTMLElement>('#jeopardy-stage'))?.focus({preventScroll:!!retained});
      }
      main.querySelectorAll<HTMLButtonElement>('[data-jeopardy-category]').forEach(tile=>{
        tile.onclick=()=>run(()=>action('pick',{tile:{category:tile.dataset.jeopardyCategory,points:Number(tile.dataset.jeopardyPoints)}}));
      });
      main.querySelectorAll<HTMLDetailsElement>('[data-jeopardy-review]').forEach(detail=>{
        if(jeopardyReviews.has(detail.dataset.jeopardyReview))detail.open=Boolean(jeopardyReviews.get(detail.dataset.jeopardyReview));
      });
    }
    if(mode==='music-connections'){
      const answer=main.querySelector<HTMLFormElement>('#connections-answer');
      if(answer){
        const boxes=Array.from(answer.querySelectorAll<HTMLInputElement>('[name=terms]'));
        const submit=$<HTMLButtonElement>('button',answer);
        const refreshSelection=()=>{
          const count=boxes.filter(box=>box.checked).length;
          boxes.forEach(box=>box.disabled=count===4&&!box.checked);
          submit.disabled=count!==4;
          $('#connections-selection',answer).textContent=tr('connections.selected',{count:number(count)});
        };
        if(previousConnections?.dataset.turn===answer.dataset.turn){
          boxes.forEach(box=>{
            box.checked=connectionPicks.includes(box.value);
            if(connectionFocus instanceof HTMLInputElement&&connectionFocus.value===box.value)
              box.focus({preventScroll:true});
          });
          if(connectionFocus instanceof HTMLButtonElement)submit.focus({preventScroll:true});
        }else if(connectionFocus)(main.querySelector<HTMLElement>('#connections-feedback, #connections-final'))?.focus();
        answer.onchange=refreshSelection;
        refreshSelection();
        answer.onsubmit=e=>{
          e.preventDefault();
          void run(()=>action('answer',{terms:boxes.filter(box=>box.checked).map(box=>box.value)}));
        };
      }else if(connectionFocus)(main.querySelector<HTMLElement>('#connections-feedback, #connections-final'))?.focus();
    }
    if(scoredControl){
      const retained=Array.from(main.querySelectorAll<HTMLButtonElement>('[data-scored-round]')).find(b=>
        b.dataset.scoredRound===scoredControl&&b.dataset.battleAnswer===scoredAnswer&&!b.disabled);
      (retained??main.querySelector<HTMLElement>('#timeline-feedback, #comparison-feedback'))?.focus({preventScroll:true});
    }
    main.querySelectorAll<HTMLButtonElement>('[data-battle-action]').forEach(b=>b.onclick=()=>run(()=>action(b.dataset.battleAction!)));
    main.querySelectorAll<HTMLButtonElement>('[data-battle-answer]').forEach(b=>b.onclick=()=>run(()=>action('answer',{answer:b.dataset.battleAnswer})));
    main.querySelectorAll<HTMLButtonElement>('[data-battle-report]').forEach(b=>b.onclick=()=>{modal(tr('battle.reportTitle'),`<p>${tr(mode==='genre-detective'?'genre.reportSampleText':'battle.reportText')}</p><button class="danger" id="confirm-link-report">${tr('report.send')}</button>`);
      $('#confirm-link-report').onclick=()=>run(async()=>{
        if(!room||room.code!==r.code||room.match!==r.match||room.roundIndex!==r.roundIndex){
          dialog.close();throw new Error(tr('error.staleRound'));
        }
        await action('report-link',{answer:b.dataset.battleReport,match:r.match,round:r.roundIndex});
        dialog.close();notice(tr('battle.reportSaved'));
      });});
    updateTimer();
    return;
  }
  const helpKey=`${r.code}:${r.match}:${r.roundIndex}`;
  if(helpState.key!==helpKey)helpState={key:helpKey,hintOpen:false,hintSeen:false,albumOpen:false};
  const content=r.phase==='lobby'?`<h2>${tr('battle.legacyRoom')}</h2><p>${tr('battle.legacyClosed')}</p>`:
  finished?`<div class="eyebrow">${tr('room.wellPlayed')}</div><h2>${tr('room.winner',{names:esc(r.players.filter((p:Data)=>p.score===Math.max(...r.players.map((p:Data)=>p.score))).map((p:Data)=>p.name).join(' & '))})}</h2><p>${tr('room.savedResults')}</p>${playerList()}`:
  `<div class="round-top"><span>${tr(round.kind==='lyrics'?'room.publicDomain':'room.originalHint')} · ${tr('room.round',{current:formatNumber(locale,r.roundIndex+1),total:formatNumber(locale,r.settings.rounds)})}</span><span class="timer" id="timer"></span></div><div class="prompt" lang="${esc(round.language||'und')}">${esc(round.prompt)}</div>${round.solution?`<div class="reveal"><p>${tr('room.solution')}</p><h2>${esc(round.solution.title)}</h2><p>${esc(round.solution.artists.join(', '))}</p></div>`:''}
    ${r.settings.answerType==='choice'?`<div class="choices">${round.choices.map((c:Data,i:number)=>`<button data-answer="${c.id}" class="${round.myAnswer===c.id?'selected':''} ${round.solution?.correctId===c.id?'correct':''}" ${r.phase!=='voting'||round.myAnswer?'disabled':''}><span>${String.fromCharCode(65+i)}.</span> ${esc(c.text)}</button>`).join('')}</div>`:r.phase==='voting'?`<form id="answer-form"><label>${tr('room.question')}<input name="answer" required maxlength="180" autocomplete="off" ${round.myAnswer?'disabled':''} value="${esc(round.myAnswer||'')}" placeholder="${tr('room.answerPlaceholder')}"></label><button class="primary" ${round.myAnswer?'disabled':''}>${tr('room.answer')}</button></form>`:''}
    <p class="minor">${tr('room.answers',{answered:formatNumber(locale,round.answered.length),players:formatNumber(locale,r.players.length)})}${round.myAnswer?' · '+tr('room.answerSaved'):''}</p><div class="helps">${round.help.hint?`<details id="help-hint" ${helpState.hintOpen?'open':''}><summary>${tr('room.hint')}</summary><p lang="${esc(round.language||'und')}">${esc(round.help.hint)}</p></details>`:''}${round.help.album?`<details id="help-album" ${round.help.hint&&!helpState.hintSeen?'hidden':''} ${helpState.albumOpen?'open':''}><summary>${tr('room.album')}</summary><p>${esc(round.help.album)}</p></details>`:''}</div>
    ${round.solution?`<a href="${esc(round.solution.source)}" target="_blank" rel="noopener noreferrer" class="button small ghost">${tr('room.songSource')}</a> <button id="report-round" class="small ghost">${tr('room.report')}</button>${host?buttons(`<button class="primary" id="next">${tr(r.roundIndex+1===r.settings.rounds?'room.results':'room.next')}</button>`):`<p>${tr('room.waitNext')}</p>`}`:''}`;
  renderRoomShell(r,content,tr('battle.legacyRoom'));
  document.querySelectorAll<HTMLElement>('[data-answer]').forEach(b=>b.onclick=()=>run(()=>action('answer',{answer:b.dataset.answer})));
  const af=document.querySelector<HTMLElement>('#answer-form');if(af)af.onsubmit=e=>{e.preventDefault();void run(()=>action('answer',{answer:new FormData(e.target as HTMLFormElement).get('answer')}));};
  if(document.querySelector('#next'))$('#next').onclick=()=>run(()=>action('next'));
  const hintDetails=document.querySelector<HTMLDetailsElement>('#help-hint'),albumDetails=document.querySelector<HTMLDetailsElement>('#help-album');
  if(hintDetails)hintDetails.ontoggle=()=>{if(helpState.key!==helpKey)return;helpState.hintOpen=hintDetails.open;if(hintDetails.open){helpState.hintSeen=true;if(albumDetails)albumDetails.hidden=false;}};
  if(albumDetails)albumDetails.ontoggle=()=>{if(helpState.key===helpKey)helpState.albumOpen=albumDetails.open;};
  if(document.querySelector('#report-round'))$('#report-round').onclick=()=>reportDialog(round.solution.contributionId);
  updateTimer();
}
function bindRoomForm(previousId:string|undefined,draft:FormData|null,focus:string|null|undefined){
  const form=main.querySelector<HTMLFormElement>(roomForms);
  if(!form)return;
  if(form.id===previousId)form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('select[name], input[name]').forEach(field=>{
    const value=draft?.get(field.name);
    if(typeof value==='string'&&(!(field instanceof HTMLSelectElement)||Array.from(field.options).some(option=>option.value===value)))field.value=value;
  });
  if(form.id==='comparison-settings'||form.id==='genre-settings'){
    form.onsubmit=e=>{
      e.preventDefault();const f=new FormData(form);
      void run(async()=>{
        const key=form.id==='genre-settings'?'genreSettings':'comparisonSettings';
        if(await action('settings',{[key]:{difficulty:f.get('difficulty'),rounds:Number(f.get('rounds'))}}))
          notice(tr('playlist.settingsSaved'));
      });
    };
  }else if(form.id==='connections-settings'){
    form.onsubmit=e=>{
      e.preventDefault();const f=new FormData(form);
      void run(async()=>{
        if(await action('settings',{connectionSettings:{variant:f.get('variant'),difficulty:f.get('difficulty')}}))
          notice(tr('playlist.settingsSaved'));
      });
    };
  }else if(form.id==='jeopardy-settings'){
    form.onsubmit=e=>{
      e.preventDefault();const f=new FormData(form);
      void run(async()=>{
        if(await action('settings',{jeopardySettings:{categories:Number(f.get('categories')),seconds:Number(f.get('seconds'))}}))
          notice(tr('playlist.settingsSaved'));
      });
    };
  }else if(form.id==='timeline-settings'){
    form.onsubmit=e=>{
      e.preventDefault();const f=new FormData(form);
      void run(async()=>{
        if(await action('settings',{timelineSettings:{period:f.get('period'),difficulty:f.get('difficulty'),rounds:Number(f.get('rounds'))}}))
          notice(tr('playlist.settingsSaved'));
      });
    };
  }else if(form.id==='playlist-settings'){
    const topic=$<HTMLSelectElement>('[name=topic]',form),custom=$<HTMLInputElement>('[name=custom]',form);
    const toggle=()=>{
      const active=topic.value==='custom';
      $('#playlist-custom',form).hidden=!active;custom.disabled=!active;custom.required=active;
    };
    topic.onchange=toggle;toggle();
    form.onsubmit=e=>{
      e.preventDefault();const f=new FormData(form);
      void run(async()=>{
        if(await action('settings',{playlistSettings:{topic:topic.value,voting:f.get('voting'),seconds:Number(f.get('seconds')),
          ...(custom.disabled?{}:{custom:custom.value})}}))notice(tr('playlist.settingsSaved'));
      });
    };
  }else{
    form.onsubmit=e=>{
      e.preventDefault();
      const f=new FormData(form);
      const picks=[f.get('choice-0'),f.get('choice-1'),f.get('choice-2')];
      if(picks[2]&&!picks[1]){notice(tr('playlist.rankGap'));return;}
      const ballot=picks.filter((value):value is string=>typeof value==='string'&&!!value);
      void run(()=>action('answer',{ballot}));
    };
    $('#playlist-abstain',form).onclick=()=>run(()=>action('answer',{ballot:[]}));
  }
  if(focus&&form.id===previousId){
    const field=form.elements.namedItem(focus);
    if(field instanceof HTMLElement)field.focus({preventScroll:true});
  }
}
function renderRoomShell(r:Data,content:string,title:string){
  main.innerHTML=`<div class="room-head"><div><div class="eyebrow">${tr('room.private')}</div><h1>${title}</h1><span class="room-code">${esc(r.code)}</span></div><div class="actions"><button class="ghost small" id="invite">${tr('room.invite')}</button><button class="ghost small" id="leave">${tr('room.leave')}</button></div></div><div class="split"><section class="panel">${content}</section><aside class="panel"><div class="step">${tr('room.yourRound',{players:formatNumber(locale,r.players.length)})}</div><h3>${tr('room.together')}</h3>${playerList()}<p class="minor">${tr('room.persistence')}</p><p class="minor" id="connection">${tr('room.connected')}</p></aside></div>`;
  $('#invite').onclick=()=>run(async()=>{const link=location.origin+localePath('/',locale)+'#raum/'+r.code;try{await navigator.clipboard.writeText(link);notice(tr('room.inviteCopied'));}catch{modal(tr('room.inviteLink'),field(tr('room.copyLink'),'invite',link,'readonly'));}});
  $('#leave').onclick=()=>{modal(tr('room.leaveTitle'),`<p>${tr('room.leaveText')}</p><button id="confirm-leave" class="danger">${tr('room.leaveButton')}</button>`);$('#confirm-leave').onclick=()=>run(async()=>{await action('leave');dialog.close();});};
}
function genreReportDialog(code:string,card:string){
  modal(tr('genre.report'),`<form id="genre-report"><label>${tr('genre.reportQuestion')}
    <textarea name="reason" required minlength="5" maxlength="500" placeholder="${tr('genre.reportPlaceholder')}"></textarea></label>
    <button class="primary">${tr('report.send')}</button></form>`);
  $('#genre-report',dialog).onsubmit=e=>{e.preventDefault();const reason=new FormData(e.target as HTMLFormElement).get('reason');
    void run(async()=>{await api('/rooms/'+code+'/genre-report','POST',{card,reason});dialog.close();notice(tr('report.thanks'));});};
}
function reportDialog(id:string){modal(tr('report.title'),`<form id="report-form"><label>${tr('report.question')}<textarea name="reason" required minlength="5" maxlength="1000" placeholder="${tr('report.placeholder')}"></textarea></label><button class="primary">${tr('report.send')}</button></form>`);$('#report-form').onsubmit=e=>{e.preventDefault();void run(async()=>{await api('/report','POST',{id,reason:new FormData(e.target as HTMLFormElement).get('reason')});dialog.close();notice(tr('report.thanks'));});};}
function updateTimer(){
  const element=document.querySelector('#timer'),deadline=room?.battle?.deadline??room?.ranking?.deadline??room?.playlist?.deadline??room?.timeline?.deadline??room?.comparisons?.deadline??room?.detective?.deadline??room?.jeopardy?.current?.deadline??room?.connections?.deadline??room?.round?.deadline;
  if(element&&deadline)element.textContent=room?.phase==='voting'||room?.phase==='submitting'?
    tr('room.seconds',{count:formatNumber(locale,Math.max(0,Math.ceil((deadline-Date.now()-offset)/1000)))}):tr('room.resolved');
}
setInterval(updateTimer,1000);
async function refreshRoom(force=false){
  if(!room?.code)return;const code=room.code,next=await api('/rooms/'+code);if(!location.hash.endsWith(code))return;
  offset=next.serverTime-Date.now();if(next.version>room.version||(force&&next.version===room.version)){room=next;renderRoom();}pollErrors=0;
}
function schedulePoll(){clearTimeout(poll);if(!location.hash.startsWith('#raum/')||!room)return;poll=setTimeout(async()=>{
  try{if(!document.hidden)await refreshRoom();}catch(e){pollErrors++;const c=document.querySelector('#connection');if(c)c.textContent=tr('room.disconnected');if(pollErrors===1)notice((e as Error).message);}
  schedulePoll();},document.hidden?15000:Math.min(15000,3000*(pollErrors+1)));}
async function enterRoom(code:string){
  if(!/^[A-Z2-9]{8}$/.test(code))throw new Error(tr('error.invalidRoom'));
  if(!await ensureMe()){
    if(location.hash===`#raum/${code}`&&(!usesWorldsLogin()||worlds.authenticated))location.hash='spielen';
    return;
  }
  try{room=await api('/rooms/'+code);}catch(e){if((e as any).status===403)room=await api('/rooms/'+code+'/join','POST',{});else throw e;}
  localStorage.setItem('mw-room',code);offset=room!.serverTime-Date.now();renderRoom();schedulePoll();
}
async function moderation(){
  if(!await ensureMe())return;
  if(!adminToken){main.innerHTML=pageTitle(tr('moderation.kicker'),tr('moderation.title'),tr('moderation.text'))+`<form class="panel" id="admin-login">${field(tr('moderation.key'),'token','','type="password" required autocomplete="off"')}<button class="primary">${tr('moderation.open')}</button></form>`;
    $('#admin-login').onsubmit=e=>{e.preventDefault();adminToken=String(new FormData(e.target as HTMLFormElement).get('token'));void run(moderation);};return;}
  let data;try{data=await api('/admin','GET',undefined,true);}catch(e){adminToken='';throw e;}
  main.innerHTML=pageTitle(tr('moderation.kicker'),tr('moderation.reviewTitle'),tr('moderation.reviewText'))+`${data.contributions.length?data.contributions.map((c:Data)=>`<article class="panel"><span class="pill">${statusName()[c.status]}</span><div lang="${esc(c.body.song.language||'und')}"><h3>${esc(c.body.song.title)} · ${esc(c.body.song.artists.join(', '))}</h3><p>${esc(c.body.prompt)}</p></div><p><a target="_blank" rel="noopener noreferrer" href="${esc(c.body.song.source)}">${tr('common.source')}</a></p><details><summary>${tr('moderation.full')}</summary><pre>${esc(JSON.stringify(c.body,null,2))}</pre></details><form data-review="${c.id}" data-revision="${c.revision}"><label>${tr('moderation.reason')}<textarea name="reason" required minlength="12" maxlength="1500"></textarea></label><label class="check"><input type="checkbox" name="evidence">${tr('moderation.evidenceCheck')}</label> <div class="actions">${c.body.kind==='metadata'?`<button name="status" value="approved" class="primary">${tr('moderation.approve')}</button>`:''}<button name="status" value="blocked" class="danger">${tr('moderation.block')}</button><button name="status" value="withdrawn">${tr('common.remove')}</button></div></form></article>`).join(''):`<div class="empty">${tr('moderation.none')}</div>`}<h2>${tr('moderation.reports')}</h2>${data.reports.map((r:Data)=>`<article class="panel"><p>${esc(r.reason)}</p><p class="minor">${tr('moderation.contribution',{id:esc(r.contribution_id)})} · ${formatDate(locale,r.created_at)}</p><button data-resolve="${r.id}" class="small">${tr('moderation.resolve')}</button></article>`).join('')||`<p>${tr('moderation.noReports')}</p>`}`;
  main.insertAdjacentHTML('beforeend',`<h2>${tr('genre.modReports')}</h2>${(data.genreReports??[]).map((report:Data)=>
    `<article class="panel"><h3><bdi lang="und">${esc(report.subject)}</bdi></h3><p lang="und">${esc(report.reason)}</p>
      <p class="minor">${formatDate(locale,report.created_at)}</p><button data-resolve="${esc(report.id)}" data-kind="genre" class="small">${tr('moderation.resolve')}</button></article>`).join('')||`<p>${tr('moderation.noReports')}</p>`}`);
  document.querySelectorAll<HTMLFormElement>('[data-review]').forEach(f=>f.onsubmit=e=>{e.preventDefault();const d=new FormData(f);void run(async()=>{await api('/admin/review','POST',{id:f.dataset.review,revision:Number(f.dataset.revision),status:(e.submitter as HTMLButtonElement).value,reason:d.get('reason'),evidenceChecked:d.has('evidence')},true);await moderation();});});
  document.querySelectorAll<HTMLElement>('[data-resolve]').forEach(b=>b.onclick=()=>run(async()=>{await api('/admin/resolve','POST',{id:b.dataset.resolve,kind:b.dataset.kind},true);await moderation();}));
}
function rights(){main.innerHTML=pageTitle(tr('rights.kicker'),tr('rights.title'),tr('rights.subtitle'))+`<article class="privacy-copy"><h2>${tr('rights.playHeading')}</h2><p>${tr('rights.playText')}</p><h2>${tr('rights.lyricsHeading')}</h2><p>${tr('rights.lyricsText')}</p><h2>${tr('rights.externalHeading')}</h2><p>${tr('rights.externalText')}</p><h2>${tr('rights.dataHeading')}</h2><p>${tr('rights.dataText')}</p><h2>${tr('rights.deleteHeading')}</h2><p>${tr('rights.deleteText')}</p><h2>${tr('rights.sources')}</h2><p><a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service ↗</a><br><a href="https://musicbrainz.org/doc/About/Data_License" target="_blank" rel="noopener noreferrer">${tr('rights.musicbrainz')}</a><br><a href="https://www.gesetze-im-internet.de/urhg/__19a.html" target="_blank" rel="noopener noreferrer">UrhG § 19a ↗</a></p></article>`;}
function rules(){main.innerHTML=pageTitle(tr('rules.pageKicker'),tr('rules.pageTitle'),tr('rules.pageText'))+`<div class="grid"><section class="panel"><div class="step">${tr('rules.prepareStep')}</div><h2>${tr('rules.prepareTitle')}</h2><p>${tr('rules.prepareText')}</p></section><section class="panel"><div class="step">${tr('rules.guessStep')}</div><h2>${tr('rules.guessTitle')}</h2><p>${tr('rules.guessText')}</p></section><section class="panel"><div class="step">${tr('rules.revealStep')}</div><h2>${tr('rules.revealTitle')}</h2><p>${tr('rules.revealText')}</p></section></div><section class="panel ranking-card"><h2>${tr('rank.name')}</h2><p>${tr('rank.publicRules')}</p></section><section class="panel ranking-card"><h2>${tr('playlist.name')}</h2><p>${tr('playlist.publicRules')}</p></section><section class="panel ranking-card"><h2>${tr('timeline.name')}</h2><p>${tr('timeline.rule')}</p></section><section class="panel ranking-card"><h2>${tr('compare.name')}</h2><p>${tr('compare.rule')}</p></section><section class="panel ranking-card"><h2>${tr('genre.name')}</h2><p>${tr('genre.rule')}</p></section><section class="panel ranking-card"><h2>${tr('jeopardy.name')}</h2><p>${tr('jeopardy.rules')}</p></section><section class="panel ranking-card"><h2>${tr('connections.name')}</h2><p>${tr('connections.rules')}</p></section><div class="info">${tr('rules.media')}</div><a href="${localePath('/',locale)}#spielen" class="button primary">${tr('rules.back')}</a>`;}
async function route(){
  clearTimeout(poll);const generation=++routeGeneration,path=location.pathname,hash=decodeURIComponent(location.hash.slice(1)||(['/ueber','/en/about'].includes(path)?'rechte':['/spiele','/en/games'].includes(path)?'regeln':'spielen'));
  document.querySelector<HTMLMetaElement>('meta[name=robots]')!.content=landingIndexing&&['/','/en'].includes(path)&&hash==='spielen'?'index,follow':'noindex,nofollow';
  const titleKeys:Data={spielen:'seo.homeTitle',entdecken:'title.discover',beitragen:'title.contribute',profil:'title.profile',rechte:'title.rights',regeln:'title.rules',moderation:'title.moderation'};document.title=titleKeys[hash]?tr(titleKeys[hash]):hash.startsWith('raum/')?tr('title.room'):'Music-Worlds';
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach(a=>{const active=a.dataset.nav===hash;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  main.innerHTML=`<p class="loading">${tr('common.loading')}</p>`;
  try{if(hash==='spielen'){home();const last=localStorage.getItem('mw-room');if(last&&me){const n=document.createElement('div');n.className='info';n.innerHTML=`${tr('route.resume')} <a href="#raum/${esc(last)}">${tr('route.reopen',{code:esc(last)})}</a>`;main.prepend(n);}}
    else if(hash==='entdecken'){catalog=await api('/catalog');if(generation!==routeGeneration)return;discover();}
    else if(hash==='beitragen')await contribute();else if(hash==='profil')await profile();else if(hash.startsWith('raum/'))await enterRoom(hash.slice(5));else if(hash==='moderation')await moderation();else if(hash==='rechte')rights();else if(hash==='regeln')rules();else{location.hash='spielen';}}
  catch(e){main.innerHTML=pageTitle(tr('route.errorKicker'),tr('route.errorTitle'),esc((e as Error).message))+`<button class="primary" id="retry">${tr('route.retry')}</button> <a class="button ghost" href="#spielen">${tr('route.home')}</a>`;$('#retry').onclick=()=>route();}
}
window.addEventListener('hashchange',()=>{window.scrollTo({top:0});void route();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)void run(()=>refreshRoom());});
document.querySelectorAll<HTMLButtonElement>('[data-language]').forEach(button=>button.onclick=()=>{
  const next=localeFrom(button.dataset.language);
  manualLocale=next;
  return run(()=>selectLanguage(next));
});
void (async()=>{localStorage.setItem('mw-language',locale);if(location.pathname==='/'&&locale==='en')history.replaceState(null,'','/en'+location.hash);shell();
 try{worlds=await api('/worlds/status');}catch{/* A failed status request still offers Worlds sign-in. */}
 try{
  me=await api('/me');document.documentElement.dataset.theme=me!.theme;
  if(manualLocale)await selectLanguage(manualLocale);
  else if(me!.language&&me!.language!==locale){
   locale=localeFrom(me!.language);localStorage.setItem('mw-language',locale);
   history.replaceState(null,'',localePath(location.pathname,locale)+location.hash);shell();
  }
 }catch{}
 resumeWorldsReturn();await route();})();
