const Role = require('../models/Role');
const Permission = require('../models/Permission');
const Audit = require('../services/auditService');

exports.list = async (req, res, next) => {
  try {
    res.json({ success: true, roles: await Role.findAll() });
  } catch (e) {
    next(e);
  }
};

exports.permissions = async (req, res, next) => {
  try {
    res.json({ success: true, permissions: await Permission.findAll() });
  } catch (e) {
    next(e);
  }
};

exports.getRolePermissions = async (req, res, next) => {
  try {
    const role = await Role.findById(Number(req.params.id));
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    res.json({ success: true, role, permissions: await Role.getPermissions(role.role_id) });
  } catch (e) {
    next(e);
  }
};

exports.setRolePermissions = async (req, res, next) => {
  try {
    const role = await Role.findById(Number(req.params.id));
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    const permissions = await Role.setPermissions(role.role_id, req.body.permission_ids);
    await Audit.log(req.session.user.user_id, 'ROLE_PERMISSIONS_UPDATE', 'roles', role.role_id, null, req.body.permission_ids);
    res.json({ success: true, permissions });
  } catch (e) {
    next(e);
  }
};
