import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createApi, prepareEmail, publicUrl } from './email.js';
import { encodeChallenge, decodeChallenge } from '../src/challenge.js';

const env = { PUBLIC_APP_URL: 'https://game.example.com', RESEND_API_KEY: 'test-only', EMAIL_FROM: 'Wordscore <play@example.com>' };
const challenge = { v:1, word:'garden', clues:[1,4], name:'Ali', attempts:3, duration:75000 };
const body = { token:encodeChallenge(challenge), friendName:'Sam', email:'sam@example.com', requestId:'b54c3111-9765-4f12-b677-f115b9058498' };
async function call(api, { payload = body, method = 'POST', url = '/api/challenges', origin = env.PUBLIC_APP_URL } = {}) {
  const req = Readable.from([JSON.stringify(payload)]);
  Object.assign(req,{ method,url,headers:{origin,'content-type':'application/json'},socket:{remoteAddress:'127.0.0.1'} });
  let status, result;
  await api(req,{ writeHead(s){status=s;},end(text){result=JSON.parse(text);}},()=>{});
  return {status,result};
}
test('email includes the result and a same-puzzle link without exposing the word in prose', () => {
  const email = prepareEmail(body,env);
  assert.match(email.text,/Ali solved a 6-letter Wordscore puzzle in 3 attempts and 1m 15s/);
  assert.ok(!email.text.includes('garden'));
  const url = new URL(email.text.match(/https:\/\/\S+/)[0]);
  assert.deepEqual(decodeChallenge(new URLSearchParams(url.hash.slice(1)).get('challenge')),challenge);
  assert.throws(()=>prepareEmail({...body,email:'bad'},env));
  assert.equal(publicUrl({PUBLIC_APP_URL:'http://localhost:5173'}),null);
});
test('sending uses a server-held key and idempotency key; success is explicit', async () => {
  let outbound;
  const api=createApi({env,send:async(url,options)=>{outbound={url,options};return {ok:true};}});
  assert.equal((await call(api)).status,200);
  assert.equal(outbound.options.headers['Idempotency-Key'],body.requestId);
  assert.equal(outbound.options.headers.Authorization,'Bearer test-only');
  assert.deepEqual(JSON.parse(outbound.options.body).to,['sam@example.com']);
});
test('configuration, origin, invalid body, provider failure and rate limits are handled', async () => {
  assert.equal((await call(createApi({env:{}}))).status,503);
  const api=createApi({env,send:async()=>({ok:true})});
  assert.equal((await call(api,{origin:'https://other.example'})).status,403);
  assert.equal((await call(api,{payload:{...body,token:'bad'}})).status,400);
  assert.equal((await call(createApi({env,send:async()=>({ok:false})}))).status,502);
  for(let i=0;i<5;i++) assert.equal((await call(api)).status,200);
  assert.equal((await call(api)).status,429);
  const config=await call(api,{method:'GET',url:'/api/share-config'});
  assert.deepEqual(config.result,{emailEnabled:true,publicUrl:env.PUBLIC_APP_URL+'/'});
});

test('quote-round keeps secret word on server, picks from .env, and handles guess/help securely', async () => {
  const customEnv = {
    PUBLIC_APP_URL: env.PUBLIC_APP_URL,
    '5-CHAR-WORD': JSON.stringify({ quote: 'Great things never come from comfort zones.', author: 'Anonymous', word: 'great' }),
    '6-CHAR-WORD': JSON.stringify({ quote: 'The secret of getting ahead is getting started.', author: 'Mark Twain', word: 'secret' }),
  };
  const customApi = createApi({ env: customEnv });
  const resCustom6 = await call(customApi, { method: 'GET', url: '/api/quote-round?length=6&revealCount=0' });
  assert.equal(resCustom6.status, 200);
  assert.ok(resCustom6.result.roundId);
  assert.equal(resCustom6.result.length, 6);
  assert.equal(resCustom6.result.source, 'env');
  // CRITICAL: Secret answer and quote MUST NEVER be sent to client during play!
  assert.equal(resCustom6.result.answer, undefined);
  assert.equal(resCustom6.result.quote, undefined);
  assert.deepEqual(resCustom6.result.revealedIndices, []);

  // Submit a non-winning guess with 0 exact matches:
  const guess1 = await call(customApi, {
    method: 'POST',
    url: '/api/guess',
    payload: { roundId: resCustom6.result.roundId, word: 'python' }
  });
  assert.equal(guess1.status, 200);
  assert.equal(guess1.result.isWin, false);
  assert.equal(guess1.result.isOver, false);
  assert.equal(guess1.result.answer, undefined); // Still hidden!
  assert.deepEqual(guess1.result.revealedIndices, []);

  // Make 2 more guesses with 0 exact matches (3 total):
  await call(customApi, { method: 'POST', url: '/api/guess', payload: { roundId: resCustom6.result.roundId, word: 'bamboo' } });
  await call(customApi, { method: 'POST', url: '/api/guess', payload: { roundId: resCustom6.result.roundId, word: 'alpaca' } });

  // At 3 attempts (before half of 10), help should be locked:
  const lockedHelpRes = await call(customApi, {
    method: 'POST',
    url: '/api/help',
    payload: { roundId: resCustom6.result.roundId }
  });
  assert.equal(lockedHelpRes.status, 400);

  // Make 2 more guesses (5 total = half tries):
  await call(customApi, { method: 'POST', url: '/api/guess', payload: { roundId: resCustom6.result.roundId, word: 'falcon' } });
  await call(customApi, { method: 'POST', url: '/api/guess', payload: { roundId: resCustom6.result.roundId, word: 'humble' } });

  // Use help to reveal 1 random letter (only 1 hint allowed):
  const helpRes = await call(customApi, {
    method: 'POST',
    url: '/api/help',
    payload: { roundId: resCustom6.result.roundId }
  });
  assert.equal(helpRes.status, 200);
  assert.equal(helpRes.result.helpCount, 1);
  assert.equal(helpRes.result.revealedIndices.length, 1);
  assert.ok(helpRes.result.newlyRevealedLetter);

  // Second help attempt should fail (only 1 hint allowed):
  const secondHelpRes = await call(customApi, {
    method: 'POST',
    url: '/api/help',
    payload: { roundId: resCustom6.result.roundId }
  });
  assert.equal(secondHelpRes.status, 400);

  // Now submit a guess that has an exact match: 'street' vs 'secret' -> 's' at 0 and 't' at 5 match!
  const guessExact = await call(customApi, {
    method: 'POST',
    url: '/api/guess',
    payload: { roundId: resCustom6.result.roundId, word: 'street' }
  });
  assert.equal(guessExact.status, 200);
  assert.equal(guessExact.result.revealed[0], 's');
  assert.equal(guessExact.result.revealed[5], 't');
  assert.ok(guessExact.result.revealedIndices.includes(0));
  assert.ok(guessExact.result.revealedIndices.includes(5));

  // Submit winning guess:
  const winGuess = await call(customApi, {
    method: 'POST',
    url: '/api/guess',
    payload: { roundId: resCustom6.result.roundId, word: 'secret' }
  });
  assert.equal(winGuess.status, 200);
  assert.equal(winGuess.result.isWin, true);
  assert.equal(winGuess.result.isOver, true);
  assert.equal(winGuess.result.answer, 'secret');
  assert.equal(winGuess.result.author, 'Mark Twain');
  assert.ok(winGuess.result.quote.includes('getting ahead'));
});

