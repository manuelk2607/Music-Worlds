import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoom, join } from '../src/core/game';
import { genreDeck, genreScore } from '../src/core/genre-cards';
import { actDetective, detectiveView, enableDetective, revealedGenreCard, tickDetective } from '../src/core/genre-detective';
import { genreTypes } from '../src/core/genre-options';
import { t } from '../src/i18n';
import { genreNotes as notesDE } from '../src/i18n/genre-notes.de';
import { genreNotes as notesEN } from '../src/i18n/genre-notes.en';

const now = 150_000;
const setup = (players = 1) => {
  const room = createRoom('ABCD2345','host','Host',now);
  enableDetective(room);
  if (players > 1) join(room,'friend','Friend',now);
  const state = room.detective!;
  const act = (id: string, action: string, extra: Partial<Parameters<typeof actDetective>[2]> = {}, at = now) =>
    actDetective(room, id, { action, match: room.match, round: room.roundIndex, ...extra }, at);
  function placeSong(position = 0) {
    if (state.deck[position].song) return;
    const song = genreDeck(state.settings.difficulty, 8)
      .find(card => card.song && !state.deck.some(existing => existing.id === card.id));
    if (song) {
      state.deck[position] = song;
      return;
    }
    const index = state.deck.findIndex((card, index) => index >= position && card.song);
    assert.ok(index >= 0);
    [state.deck[position], state.deck[index]] = [state.deck[index], state.deck[position]];
  }
  return { room, state, act, placeSong };
};
const sample = { video:'https://youtu.be/abcd1234XYZ?si=test', official:true };

test('sources, localized clues and distinct artist/song classifications cover the full editorial deck', () => {
  for (const difficulty of ['standard','expert'] as const) {
    const cards=genreDeck(difficulty,8);
    assert.equal(new Set(cards.map(card=>card.id)).size,8);
    for(const card of cards){
      assert.ok(card.sources.length);
      assert.ok(card.sources.every(source=>new URL(source).protocol==='https:'&&!source.includes('youtube.com')));
      assert.equal(new Set(card.options.map(option=>option.genre)).size,card.options.length);
      assert.equal(card.options.filter(option=>option.role==='unmatched').length,difficulty==='expert'?4:3);
      assert.ok(card.options.some(option=>option.role==='main'));
      assert.ok(card.options.some(option=>option.role==='influence'||option.role==='subgenre'));
      const all=genreScore(card.options,card.options.map(option=>option.genre));
      assert.equal(all.points,0);
      assert.ok(all.available>0);
      for(const locale of ['de','en'] as const){
        const notes=locale==='de'?notesDE:notesEN;
        assert.ok(notes[card.id].features.length>20);
        assert.ok(notes[card.id].reason.length>20);
        for(const {genre} of card.options){
          assert.ok(Object.hasOwn(genreTypes,genre));
          assert.ok(t(locale,`genre.option.${genre}`));
          assert.ok(t(locale,`genre.trait.${genre}`).length>20);
        }
      }
    }
    for(const artist of ['STARSET','Smash Into Pieces','Sleep Token']){
      const artistCard=cards.find(card=>card.artist===artist&&!card.song)!;
      const song=cards.find(card=>card.artist===artist&&card.song)!;
      assert.notDeepEqual(artistCard.options.filter(option=>option.role!=='unmatched').sort(),
        song.options.filter(option=>option.role!=='unmatched').sort());
    }
  }
});

test('scoring gives partial credit, treats defensible ambiguity neutrally and deters every-option guesses', () => {
  const card=genreDeck('standard',8).find(item=>item.id==='smash')!;
  const partial=genreScore(card.options,['rock','electronic','altMetal']);
  assert.equal(partial.points,4);
  assert.equal(partial.available,7);
  assert.equal(partial.penalty,3);
  assert.equal(partial.breakdown.find(option=>option.genre==='altMetal')?.points,0);
  assert.equal(genreScore(card.options,['rock','electronic','altMetal','jazz']).points,1);
  assert.equal(genreScore(card.options,['cinematicRock']).points,2);
  assert.equal(genreScore(card.options,['folk']).points,0);
});

test('the first valid choice is private and locked, and only revealed cards may be reported', () => {
  const {room,state,act}=setup(2);
  assert.throws(()=>act('friend','start'),/error.hostOnly/);
  assert.throws(()=>act('host','settings',{genreSettings:{difficulty:'standard',rounds:4}}),/error.settingsInvalid/);
  act('host','settings',{genreSettings:{difficulty:'expert',rounds:3}});
  act('host','start');
  assert.equal(state.deadline,now+60_000);
  const visible=detectiveView(room,'host').detective;
  assert.ok(visible.current);
  assert.equal(visible.current.options.every(option=>typeof option==='string'),true);
  assert.ok(!('sources' in visible.current));
  assert.ok(!('reason' in visible.current));
  assert.equal(visible.current.features,null);
  const card=state.deck[0];
  assert.throws(()=>revealedGenreCard(room,'host',card.id),/genre.cardNotFound/);
  assert.throws(()=>act('host','answer',{genres:[]}),/genre.pickAtLeastOne/);
  const main=card.options.find(option=>option.role==='main')!.genre;
  assert.throws(()=>act('host','answer',{genres:[main,main]}),/error.choiceInvalid/);
  act('host','answer',{genres:[main]});
  assert.equal(detectiveView(room,'friend').detective.own,undefined);
  assert.equal(detectiveView(room,'friend').detective.answered,1);
  assert.throws(()=>act('host','answer',{genres:[main]}),/error.alreadyAnswered/);
  join(room,'host','Host');
  assert.deepEqual(detectiveView(room,'host').detective.own,[main]);
  act('friend','answer',{genres:card.options.map(option=>option.genre)});
  assert.equal(room.phase,'reveal');
  assert.equal(detectiveView(room,'host').detective.outcomes[0].own?.points,3);
  assert.equal(detectiveView(room,'host').detective.outcomes[0].reason.en,notesEN[card.id].reason);
  assert.equal(detectiveView(room,'friend').detective.outcomes[0].own?.points,0);
  assert.equal(revealedGenreCard(room,'friend',card.id).id,card.id);
  assert.throws(()=>revealedGenreCard(room,'other',card.id),/error.member/);
  assert.throws(()=>revealedGenreCard(room,'friend',state.deck[1].id),/genre.cardNotFound/);
});

test('a song link is temporary, can be removed by a member, and cannot be replaced after a report', () => {
  const {room,state,act,placeSong}=setup(2);
  act('host','start');
  placeSong();
  assert.throws(()=>act('other','submit',sample),/error.member/);
  assert.throws(()=>act('friend','submit',{...sample,official:false}),/battle.officialRequired/);
  assert.throws(()=>act('friend','submit',{...sample,video:'https://unrelated.example/watch?v=abcd1234XYZ'}),/error.youtubeUrl/);
  act('friend','submit',sample);
  assert.equal(detectiveView(room,'host',now).detective.sample?.url,'https://www.youtube.com/watch?v=abcd1234XYZ');
  assert.throws(()=>act('host','report-link',{answer:'stale'}),/genre.sampleUnavailable/);
  act('host','report-link',{answer:'abcd1234XYZ'});
  assert.equal(detectiveView(room,'friend',now).detective.sample,null);
  assert.equal(state.sampleBlocked,true);
  assert.throws(()=>act('friend','submit',sample),/genre.sampleUnavailable/);
  assert.doesNotMatch(JSON.stringify(room),/abcd1234XYZ/);
  assert.equal(tickDetective(room,state.deadline),true);
  assert.equal(detectiveView(room,'friend',now).detective.outcomes[0].own,null);
});

test('a deadline or abort discards song references and completing a solo game records only points', () => {
  const {room,state,act,placeSong}=setup();
  act('host','settings',{genreSettings:{difficulty:'standard',rounds:3}});
  act('host','start');
  placeSong();
  placeSong(1);
  act('host','submit',sample);
  assert.equal(detectiveView(room,'host',state.deadline).detective.sample,null);
  assert.equal(tickDetective(room,state.deadline),true);
  assert.equal(state.sample,undefined);
  act('host','next',{});
  act('host','submit',sample);
  act('host','abort',{});
  assert.equal(room.phase,'aborted');
  assert.equal(room.detective?.sample,undefined);
  assert.doesNotMatch(JSON.stringify(room),/abcd1234XYZ/);
  assert.equal(room.history.length,0);
  act('host','rematch',{});
  act('host','start',{});
  let points=0;
  for(let round=0;round<3;round++){
    const {options,song}=room.detective!.deck[round];
    if(song)act('host','submit',sample);
    const picks=options.filter(option=>option.role!=='unmatched').map(option=>option.genre);
    points+=genreScore(options,picks).available;
    act('host','answer',{genres:picks});
    assert.equal(room.detective?.sample,undefined);
    if(round<2)act('host','next');
  }
  assert.equal(room.phase,'finished');
  assert.equal(room.history[0].scores[0].score,points);
  assert.doesNotMatch(JSON.stringify(room),/abcd1234XYZ/);
});
