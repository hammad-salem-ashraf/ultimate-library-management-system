const db=require('../config/db');
const notifications=require('./notificationService');

exports.run=async()=>{
  const c=await db.getConnection();
  try{
    await c.beginTransaction();
    const [expired]=await c.query(`SELECT r.reservation_id,r.copy_id,bc.book_id FROM reservations r LEFT JOIN book_copies bc ON bc.copy_id=r.copy_id WHERE r.status IN ('pending','approved') AND r.expiration_date<NOW() FOR UPDATE`);
    const readyNotifications=[];
    if(expired.length){
      for(const reservation of expired){
        await c.query(`UPDATE reservations SET status='expired' WHERE reservation_id=?`,[reservation.reservation_id]);
        if(!reservation.copy_id)continue;
        await c.query(`UPDATE book_copies SET status='available' WHERE copy_id=? AND status='reserved'`,[reservation.copy_id]);
        const [waiting]=await c.query(`SELECT reservation_id,user_id FROM reservations WHERE book_id=? AND status='pending' ORDER BY queue_position,reservation_date LIMIT 1 FOR UPDATE`,[reservation.book_id]);
        if(waiting.length){
          await c.query(`UPDATE reservations SET status='approved',copy_id=?,approved_at=NOW(),expiration_date=DATE_ADD(NOW(),INTERVAL 7 DAY),notification_sent=1 WHERE reservation_id=?`,[reservation.copy_id,waiting[0].reservation_id]);
          await c.query(`UPDATE book_copies SET status='reserved' WHERE copy_id=?`,[reservation.copy_id]);
          readyNotifications.push({userId:waiting[0].user_id,reservationId:waiting[0].reservation_id});
        }
        await c.query(`UPDATE books SET available_copies=(SELECT COUNT(*) FROM book_copies WHERE book_id=? AND status='available') WHERE book_id=?`,[reservation.book_id,reservation.book_id]);
      }
    }
    await c.query(`UPDATE borrowing_items SET status='overdue' WHERE status='issued' AND due_date<NOW()`);
    await c.query(`UPDATE borrowings SET status='overdue' WHERE status='active' AND due_date<NOW()`);
    await c.commit();
    for(const n of readyNotifications)try{await notifications.create({userId:n.userId,title:'Reserved book available',message:'A copy is ready for collection. Your reservation expires in seven days.',type:'success',relatedType:'reservations',relatedId:n.reservationId})}catch{}
    return {expiredReservations:expired.length};
  }catch(error){await c.rollback();throw error}finally{c.release()}
};
