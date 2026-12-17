const path = require('path');

const publicRoot=path.resolve(__dirname,'../../public');
const requestedUploadDir=path.resolve(process.cwd(),process.env.UPLOAD_DIR||'storage/uploads');
const relativeUploadPath=path.relative(publicRoot,requestedUploadDir);
const uploadDir=relativeUploadPath===''||(!relativeUploadPath.startsWith('..')&&!path.isAbsolute(relativeUploadPath))
  ? path.resolve(process.cwd(),'storage/uploads')
  : requestedUploadDir;
const requestedBackupDir=path.resolve(process.cwd(),process.env.DB_BACKUP_DIR||'storage/backups');
const backupRelative=path.relative(publicRoot,requestedBackupDir);
const backupDir=backupRelative===''||(!backupRelative.startsWith('..')&&!path.isAbsolute(backupRelative))
  ? path.resolve(process.cwd(),'storage/backups')
  : requestedBackupDir;

if (process.env.NODE_ENV === 'production' && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET === 'ultimate_library_secret_change_in_production')) {
  throw new Error('SESSION_SECRET must be set to a unique secret in production.');
}

module.exports = {
  port: parseInt(process.env.PORT) || 5000,
  env: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:5000',
  sessionSecret: process.env.SESSION_SECRET || 'ultimate_library_secret_change_in_production',
  sessionMaxAge: parseInt(process.env.SESSION_MAX_AGE) || 86400000,
  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12,
  uploadDir,
  backups: {
    enabled: process.env.DB_BACKUP_ENABLED === 'true',
    dir: backupDir,
    intervalHours: Math.max(1, parseInt(process.env.DB_BACKUP_INTERVAL_HOURS) || 24),
    retentionDays: Math.max(1, parseInt(process.env.DB_BACKUP_RETENTION_DAYS) || 14)
  },
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760,
  mail: {
    host: process.env.MAIL_HOST || 'smtp.mailtrap.io',
    port: parseInt(process.env.MAIL_PORT) || 2525,
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || 'noreply@ultimatelibrary.edu',
    fromName: process.env.MAIL_FROM_NAME || 'Ultimate Library'
  }
};

