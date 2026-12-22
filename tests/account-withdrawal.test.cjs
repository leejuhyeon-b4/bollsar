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
  const guestRecord = 'bollsar.records.v2.production.kinky.guest';
  const otherRecord = 'bollsar.records.v2.production.kinky.user.002';
  const keys = new Set([own, other, record, guestRecord, otherRecord]);
  const deletedCaches = [];
  const button = {addEventListener(_type,fn){this.click=fn;}, focus(){}};
  const confirmButton = {addEventListener(_type,fn){this.click=fn;}};
  const confirmation = {
    open: false,
    showModal(){ this.open = true; },
    close(){ this.open = false; },
    querySelector(){ return confirmButton; }
  };
  const err = {};
  const user = {id:'001',email:'alice@example.test'};
  let verified = {id:'002'}, failure = true, calls = 0, closed = 0, signedOut = 0;
  let finish;
  const context = vm.createContext({wrap:{querySelector:selector=>selector === '.auth-withdrawal' ? confirmation : button},err,
    accountId:user.id, AUTH_USER:user, deletingAccount:false, REC_KEY:'bollsar.records.v2', LEGACY_REC_KEYS:[],
    recordOwnerSuffix:user=>'user.'+user.id, close:()=>closed++,
    caches:{delete:name=>deletedCaches.push(name)},
    localStorage:{get length(){return keys.size;},key:i=>[...keys][i],removeItem:key=>keys.delete(key)},
    SB:{auth:{getUser:async()=>({data:{user:verified}}), signOut:async options=>{
      assert.equal(options.scope,'local');signedOut++;return {};
    }},rpc:async (...args)=>{
      calls++;assert.deepEqual(args,['delete_account']);
      return failure ? {error:Error()} : new Promise(resolve=>{finish=resolve;});
    }}
  });
  vm.runInContext(source.slice(source.indexOf('    const remove = wrap.querySelector'),source.indexOf('  function bindForm')).trimEnd().slice(0,-2),context);
  button.click();assert.equal(confirmation.open,true);assert.equal(calls,0);
  confirmation.close();await confirmButton.click();assert.equal(calls,0);
  button.click();await confirmButton.click();assert.equal(calls,0);
  context.AUTH_USER = {id:'002'};
  button.click();await confirmButton.click();assert.equal(calls,0);
  context.AUTH_USER = verified = user;
  button.click();await confirmButton.click();assert.equal(calls,1);assert.equal(keys.size,5);assert.equal(signedOut,0);
  failure=false;button.click();const pending=confirmButton.click();await confirmButton.click();
  assert.equal(calls,2);assert.equal(button.disabled,true);finish({});await pending;
  assert.equal(closed,1);assert.equal(signedOut,1);
  assert.deepEqual([...keys],[other, guestRecord, otherRecord]);
  assert.deepEqual(deletedCaches, []);
});
