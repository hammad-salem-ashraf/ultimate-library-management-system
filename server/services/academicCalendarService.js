const { Transaction } = require('sequelize');
const { sequelize, AcademicYear } = require('../models/sequelize');
const Audit = require('./auditService');

exports.list = async () => {
  const rows = await AcademicYear.findAll({
    attributes: ['academic_year_id', 'name', 'start_date', 'end_date', 'is_current', 'created_at'],
    order: [['start_date', 'DESC']]
  });
  return rows.map((r) => r.get({ plain: true }));
};

const isCurrentFlag = (value) => [true, 1, '1', 'true'].includes(value);

function validate(data) {
  const start = new Date(data.start_date);
  const end = new Date(data.end_date);
  if (!String(data.name || '').trim() || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw Object.assign(new Error('Name and a valid start/end date range are required'), { status: 400 });
  }
}

exports.create = async (data, user) => {
  validate(data);
  const created = await sequelize.transaction(async (t) => {
    if (isCurrentFlag(data.is_current)) {
      await AcademicYear.update({ is_current: false }, { where: {}, transaction: t });
    }
    return AcademicYear.create({
      name: data.name.trim(),
      start_date: data.start_date,
      end_date: data.end_date,
      is_current: isCurrentFlag(data.is_current)
    }, { transaction: t });
  });
  await Audit.log(user.user_id, 'ACADEMIC_YEAR_CREATE', 'academic_years', created.academic_year_id, null, data);
  return created.academic_year_id;
};

exports.update = async (id, data, user) => {
  validate(data);
  const old = await sequelize.transaction(async (t) => {
    const record = await AcademicYear.findByPk(id, {
      transaction: t,
      lock: Transaction.LOCK.UPDATE
    });
    if (!record) throw Object.assign(new Error('Academic year not found'), { status: 404 });
    const previous = record.get({ plain: true });
    if (isCurrentFlag(data.is_current)) {
      await AcademicYear.update({ is_current: false }, { where: {}, transaction: t });
    }
    await record.update({
      name: data.name.trim(),
      start_date: data.start_date,
      end_date: data.end_date,
      is_current: isCurrentFlag(data.is_current)
    }, { transaction: t });
    return previous;
  });
  await Audit.log(user.user_id, 'ACADEMIC_YEAR_UPDATE', 'academic_years', id, old, data);
};

exports.remove = async (id, user) => {
  try {
    const deleted = await AcademicYear.destroy({ where: { academic_year_id: id } });
    if (!deleted) throw Object.assign(new Error('Academic year not found'), { status: 404 });
    await Audit.log(user.user_id, 'ACADEMIC_YEAR_DELETE', 'academic_years', id);
  } catch (error) {
    if (error.parent?.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED_2') {
      throw Object.assign(new Error('This academic year is assigned to student records'), { status: 409 });
    }
    throw error;
  }
};
