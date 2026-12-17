const {spawn}=require('child_process');
const fs=require('fs');
const path=require('path');
const config=require('../config/config');
let running=false;

async function removeExpired(){
  const cutoff=Date.now()-config.backups.retentionDays*86400000;
  for(const name of await fs.promises.readdir(config.backups.dir)){
    if(!/^library-\d{8}T\d{6}Z\.sql(?:\.gz)?$/.test(name))continue;
    const file=path.join(config.backups.dir,name);const stat=await fs.promises.stat(file);
    if(stat.mtimeMs<cutoff)await fs.promises.unlink(file);
  }
}

async function run(){
  if(running)throw new Error('A database backup is already running');
  running=true;
  const dbName=process.env.DB_NAME||'ultimate_library';
  if(!/^[A-Za-z0-9_]+$/.test(dbName)){running=false;throw new Error('DB_NAME may contain only letters, numbers and underscores')}
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const target=path.join(config.backups.dir,`library-${stamp}.sql`);
  try{
    await fs.promises.mkdir(config.backups.dir,{recursive:true});
    await new Promise((resolve,reject)=>{
      let childDone=false,outputDone=false,settled=false;
      const complete=()=>{if(!settled&&childDone&&outputDone){settled=true;resolve()}};
      const fail=error=>{if(!settled){settled=true;reject(error)}};
      const args=['--single-transaction','--routines','--triggers','--default-character-set=utf8mb4','--host',process.env.DB_HOST||'127.0.0.1','--port',String(Number(process.env.DB_PORT)||3306),'--user',process.env.DB_USER||'root',dbName];
      const child=spawn(process.env.MYSQLDUMP_PATH||'mysqldump',args,{env:{...process.env,MYSQL_PWD:process.env.DB_PASSWORD||''},windowsHide:true,stdio:['ignore','pipe','pipe']});
      const output=fs.createWriteStream(target,{flags:'wx'});let stderr='';
      child.stderr.on('data',chunk=>{if(stderr.length<4000)stderr+=chunk.toString()});
      child.stdout.pipe(output);
      child.on('error',fail);output.on('error',fail);output.on('finish',()=>{outputDone=true;complete()});
      child.on('close',code=>{if(code===0){childDone=true;complete()}else fail(new Error(stderr.trim()||`mysqldump exited with code ${code}`))});
    });
    await removeExpired();
    return target;
  }catch(error){await fs.promises.unlink(target).catch(()=>{});throw error}
  finally{running=false}
}

function start(){
  if(!config.backups.enabled)return null;
  const interval=config.backups.intervalHours*60*60*1000;
  run().then(file=>console.log(`[Backup] Database snapshot written to ${file}`)).catch(error=>console.error('[Backup]',error.message));
  const timer=setInterval(()=>run().then(file=>console.log(`[Backup] Database snapshot written to ${file}`)).catch(error=>console.error('[Backup]',error.message)),interval);
  timer.unref();return timer;
}

module.exports={run,start};
