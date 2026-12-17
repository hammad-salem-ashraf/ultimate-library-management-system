require('dotenv').config({path:require('path').resolve(__dirname,'../../.env')});
const backup=require('../services/backupService');
backup.run().then(file=>{console.log(`Database snapshot written to ${file}`);process.exit(0)}).catch(error=>{console.error('[Backup failed]',error.message);process.exit(1)});
