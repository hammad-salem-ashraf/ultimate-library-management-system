function addDays(date,days){
  const base=new Date(date);const count=Number(days);
  if(!Number.isFinite(base.getTime())||!Number.isInteger(count)||count<1)throw new TypeError('A valid date and positive whole number of days are required');
  return new Date(base.getTime()+count*24*60*60*1000);
}
function overdueDays(dueAt,returnedAt=new Date()){
  const due=new Date(dueAt).getTime(),returned=new Date(returnedAt).getTime();
  if(!Number.isFinite(due)||!Number.isFinite(returned))throw new TypeError('Valid due and return dates are required');
  return Math.max(0,Math.ceil((returned-due)/(24*60*60*1000)));
}
function calculateFine(dueAt,returnedAt,ratePerDay){
  const rate=Number(ratePerDay);if(!Number.isFinite(rate)||rate<0)throw new TypeError('Fine rate must be a nonnegative number');
  return Math.round(overdueDays(dueAt,returnedAt)*rate*100)/100;
}
function outstandingBalance(amount,paid=0,waived=0){
  const values=[amount,paid,waived].map(Number);if(values.some(v=>!Number.isFinite(v)||v<0))throw new TypeError('Fine values must be nonnegative numbers');
  return Math.round(Math.max(0,values[0]-values[1]-values[2])*100)/100;
}
function pagination(page=1,limit=20,maxLimit=100){
  const p=Math.max(1,Number.parseInt(page,10)||1),l=Math.min(maxLimit,Math.max(1,Number.parseInt(limit,10)||20));
  return {page:p,limit:l,offset:(p-1)*l};
}
module.exports={addDays,overdueDays,calculateFine,outstandingBalance,pagination};
