import {de,type MessageKey} from './de';
import {en} from './en';
export const locales=['de','en'] as const;
export type Locale=typeof locales[number];
export const localeTags:Record<Locale,string>={de:'de-DE',en:'en-GB'};
const messages={de,en};
function supportedLocale(value:unknown):Locale|undefined{
  const code=String(value||'').trim().toLowerCase().split(/[-_]/)[0];
  return locales.find(locale=>locale===code);
}
export function localeFrom(value:unknown,fallback:Locale='de'):Locale{
  return supportedLocale(value)??fallback;
}
export function preferredLocale(languages:readonly string[]):Locale{
  return languages.map(supportedLocale).find(locale=>locale!==undefined)??'de';
}
export function acceptLanguage(header:string|null):Locale{
  const preferences=(header??'').split(',').map(entry=>{
    const [tag,quality]=entry.trim().split(/\s*;\s*q=/i);
    return {tag,weight:quality===undefined?1:Number(quality)};
  });
  return preferredLocale(preferences.filter(({weight})=>weight>0&&weight<=1)
    .sort((a,b)=>b.weight-a.weight).map(({tag})=>tag));
}
export function t(locale:Locale,key:MessageKey,values:Record<string,string|number>={}):string{
  return messages[locale][key].replace(/\{(\w+)\}/g,(_,name:string)=>String(values[name]??`{${name}}`));
}
export function isMessageKey(value:string):value is MessageKey{return Object.hasOwn(de,value);}
export function number(locale:Locale,value:number,options?:Intl.NumberFormatOptions){return new Intl.NumberFormat(localeTags[locale],options).format(value);}
export function date(locale:Locale,value:string|number|Date,options:Intl.DateTimeFormatOptions={dateStyle:'medium',timeStyle:'short'}){return new Intl.DateTimeFormat(localeTags[locale],options).format(new Date(value));}
type PathKind='home'|'games'|'about';
export const localePath=(path:string,locale:Locale)=>{const kind:PathKind=path==='/spiele'||path==='/en/games'?'games':path==='/ueber'||path==='/en/about'?'about':'home';return locale==='en'?(kind==='games'?'/en/games':kind==='about'?'/en/about':'/en'):(kind==='games'?'/spiele':kind==='about'?'/ueber':'/');};
export const localeFromPath=(path:string):Locale=>path==='/en'||path.startsWith('/en/')?'en':'de';
export const worldsHubHome=(locale:Locale)=>`https://worlds-hub.maki26.workers.dev/${locale==='en'?'en/':''}`;
