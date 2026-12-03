import test from 'node:test';import assert from 'node:assert/strict';
import {de} from '../src/i18n/de';import {en} from '../src/i18n/en';import {acceptLanguage,date,localeFrom,localeFromPath,localePath,number,preferredLocale,t} from '../src/i18n';
test('German and English catalogues contain the same complete non-empty message set',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(de).sort());for(const value of Object.values(en))assert.ok(value.trim().length>0);
  assert.equal(t('de','nav.play'),'Spielen');assert.equal(t('en','nav.play'),'Play');assert.equal(t('en','room.answers',{answered:2,players:3}),'2 of 3 answers submitted');
});
test('locale detection, routes, numbers and dates follow the active language',()=>{
  assert.equal(localeFrom('en-US'),'en');assert.equal(localeFrom('fr-FR'),'de');assert.equal(localeFromPath('/en/about'),'en');assert.equal(localePath('/ueber','en'),'/en/about');assert.equal(localePath('/en/games','de'),'/spiele');
  assert.match(number('de',1234.5),/1[.\s]234,5/);assert.match(number('en',1234.5),/1,234\.5/);const release='2026-11-04T15:00:00Z',utc={dateStyle:'short',timeStyle:'short',timeZone:'UTC'} as const;
  assert.equal(date('de',release,utc),'04.11.26, 15:00');
  assert.equal(date('en',release,utc),'04/11/2026, 15:00');
});

test('language negotiation skips unsupported languages and respects browser priorities',()=>{
  assert.equal(preferredLocale(['fr-FR','en-GB','de-DE']),'en');
  assert.equal(preferredLocale(['de-AT','en-GB']),'de');
  assert.equal(preferredLocale(['fr-FR']),'de');
  assert.equal(acceptLanguage('fr-FR, de-AT;q=0.5, en-GB;q=0.9'),'en');
  assert.equal(acceptLanguage('en-GB;q=0, fr-FR;q=0.1'),'de');
});
