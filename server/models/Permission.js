const { Permission: PermissionModel } = require('./sequelize');

const Permission = {
  async findAll() {
    const rows = await PermissionModel.findAll({
      where: { is_active: true },
      order: [['resource', 'ASC'], ['action', 'ASC']]
    });
    return rows.map((p) => p.get({ plain: true }));
  },

  async findById(id) {
    const row = await PermissionModel.findByPk(id);
    return row ? row.get({ plain: true }) : null;
  },

  async findByName(name) {
    const row = await PermissionModel.findOne({ where: { name } });
    return row ? row.get({ plain: true }) : null;
  },

  async create(data) {
    const row = await PermissionModel.create({
      name: data.name,
      resource: data.resource,
      action: data.action,
      description: data.description
    });
    return this.findById(row.permission_id);
  },

  async update(id, data) {
    const allowed = {};
    for (const key of ['name', 'resource', 'action', 'description', 'is_active']) {
      if (data[key] !== undefined) allowed[key] = data[key];
    }
    if (Object.keys(allowed).length > 0) {
      await PermissionModel.update(allowed, { where: { permission_id: id } });
    }
    return this.findById(id);
  },

  async remove(id) {
    const deleted = await PermissionModel.destroy({ where: { permission_id: id } });
    return deleted > 0;
  }
};

module.exports = Permission;
