const test=require('node:test');
const assert=require('node:assert/strict');
const policy=require('../server/utils/libraryPolicy');

test('borrowing deadline is calculated from the issue time',()=>{
  const issued=new Date('2026-12-01T09:30:00.000Z');
  assert.equal(policy.addDays(issued,14).toISOString(),'2026-12-15T09:30:00.000Z');
});

test('overdue periods count whole or partial late days, never negative days',()=>{
  const due=new Date('2026-12-01T12:00:00.000Z');
  assert.equal(policy.overdueDays(due,new Date('2026-12-02T11:59:00.000Z')),1);
  assert.equal(policy.overdueDays(due,new Date('2026-12-02T12:01:00.000Z')),2);
  assert.equal(policy.overdueDays(due,new Date('2026-12-01T11:00:00.000Z')),0);
});

test('fine totals use configured daily rates and currency precision',()=>{
  const due=new Date('2026-12-01T00:00:00.000Z');
  assert.equal(policy.calculateFine(due,new Date('2026-12-04T00:00:00.000Z'),1.25),3.75);
  assert.equal(policy.calculateFine(due,new Date('2026-11-30T00:00:00.000Z'),1.25),0);
  assert.equal(policy.calculateFine(due,new Date('2026-12-02T00:00:00.000Z'),0),0);
});

test('outstanding balances subtract verified payments and approved waivers',()=>{
  assert.equal(policy.outstandingBalance(20,5,2.5),12.5);
  assert.equal(policy.outstandingBalance(20,30,0),0);
});

test('pagination bounds invalid and excessive values',()=>{
  assert.deepEqual(policy.pagination(-3,1000),{page:1,limit:100,offset:0});
  assert.deepEqual(policy.pagination(3,25),{page:3,limit:25,offset:50});
});

test('policy helpers reject invalid input instead of calculating silently',()=>{
  assert.throws(()=>policy.addDays('invalid',3),TypeError);
  assert.throws(()=>policy.addDays(new Date(),0),TypeError);
  assert.throws(()=>policy.calculateFine(new Date(),new Date(),-1),TypeError);
  assert.throws(()=>policy.outstandingBalance(1,-1,0),TypeError);
});
