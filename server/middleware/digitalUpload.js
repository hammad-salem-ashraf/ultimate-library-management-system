const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/config');

const allowed = new Set(['.pdf','.epub','.doc','.docx','.ppt','.pptx']);
const storage = multer.diskStorage({
  destination: (_req,_file,cb) => cb(null,config.uploadDir),
  filename: (_req,file,cb) => cb(null,`${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
module.exports = multer({
  storage,
  limits: { fileSize: config.maxFileSize, files: 1 },
  fileFilter: (_req,file,cb) => {
    const ext=path.extname(file.originalname).toLowerCase();
    const valid=allowed.has(ext) && (file.mimetype==='application/pdf' || file.mimetype==='application/epub+zip' || file.mimetype.startsWith('application/vnd.openxmlformats-officedocument') || file.mimetype==='application/msword' || file.mimetype==='application/vnd.ms-powerpoint');
    cb(valid?null:Object.assign(new Error('Only PDF, EPUB, Word and PowerPoint files are accepted'),{status:400}),valid);
  }
}).single('file');
