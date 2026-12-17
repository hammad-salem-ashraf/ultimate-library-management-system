const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const reportService = require('../services/reportService');
const db=require('../config/db');

exports.myStatement=async(req,res,next)=>{try{const id=req.session.user.user_id;const [[user]]=await db.query(`SELECT first_name,last_name,username FROM users WHERE user_id=?`,[id]);const [items]=await db.query(`SELECT br.transaction_number,br.borrow_date,br.due_date,bi.return_date,bi.status,b.title,bc.copy_code FROM borrowings br JOIN borrowing_items bi ON bi.borrowing_id=br.borrowing_id JOIN book_copies bc ON bc.copy_id=bi.copy_id JOIN books b ON b.book_id=bc.book_id WHERE br.user_id=? ORDER BY br.borrow_date DESC LIMIT 500`,[id]);const [fines]=await db.query(`SELECT fine_type,amount,paid_amount,waived_amount,status,generated_date FROM fines WHERE user_id=? ORDER BY generated_date DESC LIMIT 200`,[id]);const [payments]=await db.query(`SELECT payment_number,amount,currency,status,payment_date,receipt_number FROM payments WHERE user_id=? ORDER BY payment_date DESC LIMIT 200`,[id]);res.type('application/pdf').attachment(`library-statement-${user.username}.pdf`);const pdf=new PDFDocument({margin:48,size:'A4'});pdf.pipe(res);pdf.fillColor('#147d55').fontSize(20).text('Personal library statement');pdf.moveDown(.3).fillColor('#26382f').fontSize(10).text(`${user.first_name} ${user.last_name} · ${user.username}`);pdf.text(`Generated ${new Date().toLocaleString()}`);pdf.moveDown();pdf.fillColor('#147d55').fontSize(14).text('Borrowing and return history');pdf.moveDown(.4);if(!items.length)pdf.fillColor('#26382f').fontSize(10).text('No borrowing records.');for(const x of items){pdf.fillColor('#26382f').fontSize(10).text(`${x.title} (${x.copy_code})`);pdf.fontSize(9).fillColor('#65736b').text(`${x.transaction_number} · issued ${new Date(x.borrow_date).toLocaleDateString()} · due ${new Date(x.due_date).toLocaleDateString()} · ${x.status}${x.return_date?` · returned ${new Date(x.return_date).toLocaleDateString()}`:''}`);pdf.moveDown(.45)}pdf.moveDown().fillColor('#147d55').fontSize(14).text('Fines and payments');pdf.moveDown(.4);for(const x of fines)pdf.fillColor('#26382f').fontSize(9).text(`Fine ${x.fine_type} · ${Number(x.amount).toFixed(2)} · paid ${Number(x.paid_amount).toFixed(2)} · waived ${Number(x.waived_amount).toFixed(2)} · ${x.status} · ${new Date(x.generated_date).toLocaleDateString()}`);for(const x of payments)pdf.fillColor('#26382f').fontSize(9).text(`Payment ${x.receipt_number||x.payment_number} · ${x.currency} ${Number(x.amount).toFixed(2)} · ${x.status} · ${new Date(x.payment_date).toLocaleDateString()}`);pdf.end()}catch(error){next(error)}};

exports.export = async (req, res, next) => {
  try {
    const { name, title, rows } = await reportService.getReport(req.params.name, req.query);
    if (req.params.format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Ultimate Library';
      const sheet = workbook.addWorksheet(title.slice(0, 31));
      if (rows.length) {
        sheet.columns = Object.keys(rows[0]).map((key) => ({ header: key.replace(/_/g, ' ').toUpperCase(), key, width: Math.min(32, Math.max(14, key.length + 3)) }));
        sheet.addRows(rows);
      } else sheet.addRow(['No records for the selected period']);
      sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF147D55' } };
      sheet.views = [{ state: 'frozen', ySplit: 1 }];
      res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.attachment(`${name}-report.xlsx`);
      return await workbook.xlsx.write(res).then(() => res.end());
    }
    res.type('application/pdf');
    res.attachment(`${name}-report.pdf`);
    const pdf = new PDFDocument({ margin: 42, size: 'A4', layout: 'landscape' });
    pdf.pipe(res);
    pdf.fontSize(18).fillColor('#147d55').text(title);
    pdf.moveDown(.3).fontSize(9).fillColor('#65736b').text(`Generated ${new Date().toLocaleString()} · ${rows.length} records`);
    pdf.moveDown();
    if (!rows.length) pdf.fontSize(11).fillColor('#14261f').text('No records for the selected period.');
    else {
      const keys = Object.keys(rows[0]);
      const usableWidth = pdf.page.width - pdf.page.margins.left - pdf.page.margins.right;
      const colWidth = usableWidth / keys.length;
      const drawHeader = () => {
        const y = pdf.y;
        keys.forEach((key, i) => pdf.fontSize(7).fillColor('#147d55').text(key.replace(/_/g, ' ').toUpperCase(), pdf.page.margins.left + i * colWidth, y, { width: colWidth - 5, height: 24 }));
        pdf.moveDown(1.3).strokeColor('#dce7df').moveTo(pdf.page.margins.left, pdf.y).lineTo(pdf.page.width - pdf.page.margins.right, pdf.y).stroke();
        pdf.moveDown(.45);
      };
      drawHeader();
      for (const row of rows) {
        if (pdf.y > pdf.page.height - pdf.page.margins.bottom - 40) { pdf.addPage(); drawHeader(); }
        const y = pdf.y;
        keys.forEach((key, i) => pdf.fontSize(7).fillColor('#26382f').text(String(row[key] ?? ''), pdf.page.margins.left + i * colWidth, y, { width: colWidth - 5, height: 30, ellipsis: true }));
        pdf.moveDown(1.5);
      }
    }
    pdf.end();
  } catch (error) { next(error); }
};
