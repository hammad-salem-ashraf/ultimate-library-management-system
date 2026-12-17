const { Op, Transaction } = require('sequelize');
const { sequelize, Role: RoleModel, Permission: PermissionModel, RolePermission } = require('./sequelize');

const Role = {
  async findAll() {
    const rows = await RoleModel.findAll({
      attributes: ['role_id', 'name', 'display_name', 'description', 'is_active'],
      where: { is_active: true },
      order: [['display_name', 'ASC']]
    });
    return rows.map((r) => r.get({ plain: true }));
  },

  async findById(id) {
    const role = await RoleModel.findByPk(id);
    return role ? role.get({ plain: true }) : null;
  },

  async findByName(name) {
    const role = await RoleModel.findOne({ where: { name } });
    return role ? role.get({ plain: true }) : null;
  },

  async create(data) {
    const role = await RoleModel.create({
      name: data.name,
      display_name: data.display_name,
      description: data.description,
      is_system: Boolean(data.is_system),
      is_active: data.is_active !== false
    });
    return this.findById(role.role_id);
  },

  async update(id, data) {
    const allowed = {};
    for (const key of ['name', 'display_name', 'description', 'is_active']) {
      if (data[key] !== undefined) allowed[key] = data[key];
    }
    if (Object.keys(allowed).length > 0) {
      await RoleModel.update(allowed, { where: { role_id: id } });
    }
    return this.findById(id);
  },

  async remove(id) {
    const deleted = await RoleModel.destroy({ where: { role_id: id } });
    return deleted > 0;
  },

  async getPermissions(roleId) {
    const role = await RoleModel.findByPk(roleId, {
      include: [{
        model: PermissionModel,
        where: { is_active: true },
        required: false,
        through: { attributes: [] }
      }]
    });
    if (!role) return [];
    return (role.Permissions || []).map((p) => p.get({ plain: true }));
  },

  async setPermissions(roleId, permissionIds) {
    await sequelize.transaction(async (t) => {
      const role = await RoleModel.findByPk(roleId, {
        transaction: t,
        lock: Transaction.LOCK.UPDATE
      });
      if (!role) throw Object.assign(new Error('Role not found'), { status: 404 });
      if (role.name === 'administrator') {
        throw Object.assign(new Error('Administrator permissions are protected'), { status: 409 });
      }
      const ids = [...new Set((permissionIds || []).map(Number).filter(Number.isFinite))];
      if (ids.length) {
        const valid = await PermissionModel.findAll({
          attributes: ['permission_id'],
          where: { permission_id: { [Op.in]: ids }, is_active: true },
          transaction: t
        });
        if (valid.length !== ids.length) {
          throw Object.assign(new Error('One or more permission IDs are invalid'), { status: 400 });
        }
      }
      await RolePermission.destroy({ where: { role_id: roleId }, transaction: t });
      if (ids.length) {
        await RolePermission.bulkCreate(
          ids.map((permission_id) => ({ role_id: roleId, permission_id })),
          { transaction: t }
        );
      }
    });
    return this.getPermissions(roleId);
  }
};

module.exports = Role;
