const { SystemSetting } = require('../models/sequelize');
const Audit = require('./auditService');

exports.list = async () => {
  const rows = await SystemSetting.findAll({
    attributes: ['setting_id', 'setting_key', 'setting_value', 'setting_type', 'category', 'description', 'is_public', 'updated_at'],
    order: [['category', 'ASC'], ['setting_key', 'ASC']]
  });
  return rows.map((r) => r.get({ plain: true }));
};

exports.getMap = async () => {
  const rows = await SystemSetting.findAll({
    attributes: ['setting_key', 'setting_value', 'is_public']
  });
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
};

exports.update = async (key, value, user) => {
  const instance = await SystemSetting.findOne({ where: { setting_key: key } });
  if (!instance) {
    const e = new Error('Setting not found');
    e.status = 404;
    throw e;
  }
  const setting = instance.get({ plain: true });
  let stored = value;
  if (setting.setting_type === 'integer' && !Number.isInteger(Number(value))) {
    throw Object.assign(new Error('Value must be an integer'), { status: 400 });
  }
  if (setting.setting_type === 'decimal' && !Number.isFinite(Number(value))) {
    throw Object.assign(new Error('Value must be numeric'), { status: 400 });
  }
  if (setting.setting_type === 'boolean' && ![true, false, 0, 1, 'true', 'false', '0', '1'].includes(value)) {
    throw Object.assign(new Error('Value must be boolean'), { status: 400 });
  }
  if (setting.setting_type === 'json') {
    try {
      stored = JSON.stringify(typeof value === 'string' ? JSON.parse(value) : value);
    } catch {
      throw Object.assign(new Error('Value must be valid JSON'), { status: 400 });
    }
  } else {
    stored = String(value);
  }

  await instance.update({ setting_value: stored, updated_by: user.user_id });
  await Audit.log(user.user_id, 'SETTING_UPDATE', 'system_settings', setting.setting_id, setting, { ...setting, setting_value: stored });
  return { ...setting, setting_value: stored };
};
