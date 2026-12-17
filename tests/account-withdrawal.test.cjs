const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('withdrawal checks consent and server identity, handles retry, and cleans only the deleted account', async () => {
  const source = fs.readFileSync('data.js','utf8');
  const sql = fs.readFileSync('database/supabase-security.sql','utf8');
  assert.match(sql,/delete from auth\.users where id = \(select auth\.uid\(\)\)/i);
  assert.match(sql,/references auth\.users\(id\) on delete cascade/i);
  assert.match(sql,/revoke all on function public\.delete_account\(\) from anon/i);
  const own = 'bollsar.visit-colors.v1.production.kinky.theme.lola.alice';
  const other = 'bollsar.visit-colors.v1.production.kinky.theme.lola.other.alice';
  const record = 'bollsar.records.v2.production.kinky.user.001';
  const keys = new Set([own,other,record,'bollsar.records.v2.production.kinky.guest']);
  const button = {addEventListener(_type,fn){this.click=fn;}};
  const err = {};
  const user = {id:'001',email:'alice@example.test'};
  let consent = false, verified = {id:'002'}, failure = true, calls = 0, closed = 0, signedOut = 0;
  let finish;
  const context = vm.createContext({wrap:{querySelector:()=>button},window:{confirm:()=>consent},err,
    AUTH_USER:user, deletingAccount:false, REC_KEY:'bollsar.records.v2', LEGACY_REC_KEYS:[],
    recordOwnerSuffix:user=>'user.'+user.id, close:()=>closed++,
    localStorage:{get length(){return keys.size;},key:i=>[...keys][i],removeItem:key=>keys.delete(key)},
    SB:{auth:{getUser:async()=>({data:{user:verified}}), signOut:async options=>{
      assert.equal(options.scope,'local');signedOut++;return {};
    }},rpc:async (...args)=>{
      calls++;assert.deepEqual(args,['delete_account']);
      return failure ? {error:Error()} : new Promise(resolve=>{finish=resolve;});
    }}
  });
  vm.runInContext(source.slice(source.indexOf('    const remove = wrap.querySelector'),source.indexOf('  function bindForm')).trimEnd().slice(0,-2),context);
  await button.click();assert.equal(calls,0);
  consent=true;await button.click();assert.equal(calls,0);
  verified=user;await button.click();assert.equal(calls,1);assert.equal(keys.size,4);assert.equal(signedOut,0);
  failure=false;const pending=button.click();await button.click();
  assert.equal(calls,2);assert.equal(button.disabled,true);finish({});await pending;
  assert.equal(closed,1);assert.equal(signedOut,1);
  assert.deepEqual([...keys],[other,'bollsar.records.v2.production.kinky.guest']);
});
