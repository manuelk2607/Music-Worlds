import { AppError,normalized } from '../domain';
import { fail,roomSummary,shuffle,type Action,type Room } from './game';
import { submittedVideo,watchURL } from './room-video';

export type RankSettings={count:number;seconds:number;source:'catalog'|'links'};
export type RankTrack={title:string;artist:string;video?:string};
export type RankAction=Action & {rankSettings?:RankSettings;video?:string;official?:boolean;title?:string};
type Assigned=Record<number,number>;
export type Ranking={
  settings:RankSettings;
  tracks:RankTrack[];
  ranks:Record<string,Assigned>;
  reports:Record<number,string[]>;
  deadline:number;
  expires:number;
};
const lifetime=45*60_000;
const intake=180_000;
const initial=(settings:RankSettings):Ranking=>({settings,tracks:[],ranks:{},reports:{},deadline:0,expires:0});
export function enableRanking(r:Room){r.ranking=initial({count:5,seconds:60,source:'catalog'});}
const active=(r:Room)=>r.phase==='submitting'||r.phase==='voting';
const assignments=(b:Ranking,id:string)=>b.ranks[id]??{};
const allRanked=(r:Room,b:Ranking)=>r.players.every(player=>assignments(b,player.id)[r.roundIndex]!==undefined);

function abort(r:Room,b:Ranking){
  b.tracks=[];b.ranks={};b.reports={};
  r.phase='aborted';
}
function next(r:Room,b:Ranking,now:number){
  if(r.roundIndex+1>=b.tracks.length){
    b.tracks=b.tracks.map(({title,artist})=>({title,artist}));
    b.reports={};
    r.phase='finished';
    r.history=[...r.history,{match:r.match,scores:structuredClone(r.players)}].slice(-10);
    return;
  }
  r.roundIndex++;
  r.phase='voting';
  b.deadline=Math.min(now+b.settings.seconds*1000,b.expires);
}
function begin(r:Room,b:Ranking,pool:RankTrack[],now:number){
  b.tracks=shuffle(pool).slice(0,b.settings.count);
  r.roundIndex=-1;
  next(r,b,now);
}
export function tickRanking(r:Room,now=Date.now()){
  const b=r.ranking!;
  if(!active(r)||now<b.deadline)return false;
  if(now>=b.expires||r.phase==='submitting')abort(r,b);
  else next(r,b,now);
  return true;
}
export function actRanking(r:Room,id:string,a:RankAction,pool:RankTrack[]=[],now=Date.now()){
  const b=r.ranking!;
  fail(r.players.some(player=>player.id===id),'error.member',403);
  if(a.action==='leave'){
    r.players=r.players.filter(player=>player.id!==id);
    if(r.host===id)r.host=r.players[0]?.id||'';
    if(active(r)&&!r.players.length)abort(r,b);
    else if(r.phase==='voting'&&allRanked(r,b))next(r,b,now);
    return;
  }
  fail(a.match===r.match,'error.staleGame');
  if(a.action==='submit'){
    fail(r.phase==='submitting'&&now<b.deadline,'battle.submissionsClosed');
    const video=submittedVideo(a.video,a.official),title=a.title?.trim()??'';
    fail(title.length>=1&&title.length<=140&&!/(?:https?:|www\.|youtu\.be)/i.test(title),'rank.invalidTitle',400);
    fail(!b.tracks.some(track=>track.video===video),'battle.duplicateVideo');
    b.tracks.push({title,artist:'',video});
    if(b.tracks.length===b.settings.count)begin(r,b,b.tracks,now);
    return;
  }
  if(a.action==='answer'||a.action==='report-link'){
    fail(r.phase==='voting'&&now<b.deadline,'error.roundClosed');
    fail(a.round===r.roundIndex,'error.staleRound');
    if(a.action==='report-link'){
      fail(b.tracks[r.roundIndex].video,'error.choiceInvalid',400);
      b.reports[r.roundIndex]=[...new Set([...(b.reports[r.roundIndex]??[]),id])];
      return;
    }
    const ranks=assignments(b,id),rank=Number(a.answer);
    fail(ranks[r.roundIndex]===undefined,'error.alreadyAnswered');
    fail(Number.isInteger(rank)&&rank>=1&&rank<=b.settings.count,'error.choiceInvalid',400);
    fail(!Object.values(ranks).includes(rank),'rank.occupied',409);
    b.ranks[id]={...ranks,[r.roundIndex]:rank};
    if(allRanked(r,b))next(r,b,now);
    return;
  }
  fail(r.host===id,'error.hostOnly',403);
  switch(a.action){
    case 'settings':{
      fail(r.phase==='lobby','error.settingsLobby');
      const s=a.rankSettings;
      fail(s&&Number.isInteger(s.count)&&s.count>=3&&s.count<=8&&[30,60,90,120].includes(s.seconds)&&
        ['catalog','links'].includes(s.source),'error.settingsInvalid',400);
      b.settings=s!;
      return;
    }
    case 'start':{
      fail(r.phase==='lobby','error.gameRunning');
      const unique=[...new Map(pool.map(x=>[normalized(x.title)+'|'+normalized(x.artist),x])).values()];
      if(b.settings.source==='catalog')fail(unique.length>=b.settings.count,'rank.notEnoughTracks',409,{count:unique.length});
      r.match=crypto.randomUUID();
      r.players.forEach(player=>player.score=0);
      b.expires=Math.min(r.expires,now+lifetime);
      if(b.settings.source==='catalog')begin(r,b,unique,now);
      else{
        r.phase='submitting';
        b.deadline=Math.min(now+intake,b.expires);
      }
      return;
    }
    case 'abort':
      fail(active(r),'error.roundClosed');
      abort(r,b);
      return;
    case 'rematch':
      fail(r.phase==='aborted'||r.phase==='finished','error.gameNotFinished');
      r.ranking=initial(b.settings);
      r.roundIndex=-1;
      r.phase='lobby';
      return;
    default:throw new AppError(400,'error.actionUnknown');
  }
}

export function rankingView(r:Room,id:string,now=Date.now()){
  fail(r.players.some(player=>player.id===id),'error.member',403);
  const b=r.ranking!,own=assignments(b,id),published=r.phase==='finished',revealed=r.phase==='voting'||published;
  const reported=b.reports[r.roundIndex]?.includes(id)??false;
  const current=r.phase==='voting'&&now<b.expires?b.tracks[r.roundIndex]:undefined;
  const tracks=revealed?b.tracks.slice(0,r.roundIndex+1).map(({title,artist})=>({title,artist})):[];
  const comparisons=published?tracks.map((track,index)=>{
    const positions=r.players.map(player=>({id:player.id,rank:assignments(b,player.id)[index]??null}));
    const values=positions.flatMap(p=>p.rank===null?[]:[p.rank]);
    return {...track,positions,spread:values.length?Math.max(...values)-Math.min(...values):null};
  }):[];
  return {...roomSummary(r,now),mode:'blind-ranking' as const,ranking:{
    settings:b.settings,deadline:b.deadline,submitted:b.tracks.length,
    own,tracks,comparisons,ready:r.players.filter(player=>assignments(b,player.id)[r.roundIndex]!==undefined).length,
    current:current?{
      external:reported?null:current.video?watchURL(current.video):
        'https://www.youtube.com/results?'+new URLSearchParams({search_query:[current.artist,current.title,'official'].filter(Boolean).join(' ')}),
      direct:!!current.video,reported,needsReview:id===r.host&&!!b.reports[r.roundIndex]?.length,
    }:null,
  }};
}
