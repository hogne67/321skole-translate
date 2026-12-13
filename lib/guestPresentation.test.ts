import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getGuestPresentationRole } from './guestPresentation';
import { roleFromPathname } from './guestRole';
import { getStudentAccessMode } from './studentAccessMode';

test('teacher and parent exploration survives shared paths without upgrading a profile', () => {
  for(const role of ['teacher','parent','student'] as const){
    assert.equal(roleFromPathname('/nb/'+role),role);
    assert.equal(roleFromPathname('/nb/content'),null);
    assert.equal(roleFromPathname('/pt/tools'),null);
    assert.equal(getGuestPresentationRole({isAnonymous:true,uid:'synthetic-guest',guestRole:role,pupil:null}),role);
  }
});
test('a confirmed code session or changed code never becomes an explorer', () => {
  for(const status of ['active','code_changed'] as const)for(const role of ['teacher','parent','student'] as const){
    assert.equal(getGuestPresentationRole({isAnonymous:true,uid:'pupil',guestRole:role,pupil:{uid:'pupil',status}}),null);
  }
});
test('registered accounts ignore remembered guest roles; unresolved sessions do not render an explorer',()=>{
  for(const guestRole of ['teacher','parent','student'] as const){
    assert.equal(getGuestPresentationRole({isAnonymous:false,uid:'account',guestRole,pupil:null}),null);
    assert.equal(getGuestPresentationRole({isAnonymous:true,uid:null,guestRole,pupil:null}),null);
  }
});
test('stale pupil context from another session is not used',()=>{
  assert.equal(getGuestPresentationRole({isAnonymous:true,uid:'new-guest',guestRole:'parent',pupil:{uid:'old-pupil',status:'active'}}),'parent');
});
test('explorer roles do not change the existing pupil-only policy',()=>{
  assert.equal(getStudentAccessMode(null,{isAnonymous:true}),'space_only');
  assert.equal(getStudentAccessMode({role:'student',schoolId:'synthetic-school',schoolStatus:'active',onboardingComplete:true}),'space_only');
});
