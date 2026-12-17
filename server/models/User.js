const { Op } = require('sequelize');
const {
  sequelize,
  User: UserModel,
  Role: RoleModel,
  Permission: PermissionModel,
  UserRole
} = require('./sequelize');

function serializeUser(instance) {
  if (!instance) return null;
  const plain = instance.get({ plain: true });
  const activeRoles = (plain.Roles || []).filter((r) => r.is_active !== false);
  delete plain.Roles;
  plain.roles = activeRoles.map((r) => r.name).join(',') || null;
  plain.role_display_names = activeRoles.map((r) => r.display_name).join(',') || null;
  return plain;
}

const roleInclude = [{
  model: RoleModel,
  where: { is_active: true },
  required: false,
  through: { attributes: [] }
}];

const User = {
  async create(userData) {
    const {
      username, email, password_hash, first_name, last_name,
      phone, profile_picture
    } = userData;
    const created = await UserModel.create({
      username,
      email,
      password_hash,
      first_name,
      last_name,
      phone: phone || null,
      profile_picture: profile_picture || null,
      status: 'pending'
    });
    return this.findById(created.user_id);
  },

  async findById(id) {
    const user = await UserModel.findByPk(id, { include: roleInclude });
    return serializeUser(user);
  },

  async findByUsername(username) {
    const user = await UserModel.findOne({ where: { username }, include: roleInclude });
    return serializeUser(user);
  },

  async findByEmail(email) {
    const user = await UserModel.findOne({ where: { email }, include: roleInclude });
    return serializeUser(user);
  },

  async findAll({ page = 1, limit = 20, search = '', status = '', role = '' } = {}) {
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const offset = (safePage - 1) * safeLimit;

    const where = {};
    if (search) {
      const like = `%${search}%`;
      where[Op.or] = [
        { username: { [Op.like]: like } },
        { email: { [Op.like]: like } },
        { first_name: { [Op.like]: like } },
        { last_name: { [Op.like]: like } }
      ];
    }
    if (status) {
      where.status = status;
    }

    const include = [{
      model: RoleModel,
      where: role ? { name: role, is_active: true } : { is_active: true },
      required: Boolean(role),
      through: { attributes: [] }
    }];

    const rows = await UserModel.findAll({
      attributes: [
        'user_id', 'username', 'email', 'first_name', 'last_name',
        'phone', 'status', 'is_verified', 'last_login_at', 'created_at'
      ],
      where,
      include,
      order: [['created_at', 'DESC']],
      limit: safeLimit,
      offset,
      subQuery: false
    });

    return { users: rows.map(serializeUser) };
  },

  async update(id, data) {
    const allowed = {};
    for (const key of ['username', 'email', 'first_name', 'last_name', 'phone', 'profile_picture', 'status', 'is_verified']) {
      if (data[key] !== undefined) allowed[key] = data[key];
    }
    if (Object.keys(allowed).length > 0) {
      await UserModel.update(allowed, { where: { user_id: id } });
    }
    return this.findById(id);
  },

  async updatePassword(id, passwordHash) {
    await UserModel.update(
      { password_hash: passwordHash, password_reset_token: null, password_reset_expires: null },
      { where: { user_id: id } }
    );
    return this.findById(id);
  },

  async delete(id) {
    const deleted = await UserModel.destroy({ where: { user_id: id } });
    return deleted > 0;
  },

  async archive(id) {
    await UserModel.update({ status: 'archived' }, { where: { user_id: id } });
    return this.findById(id);
  },

  async activate(id) {
    await UserModel.update({ status: 'active', is_verified: true }, { where: { user_id: id } });
    return this.findById(id);
  },

  async deactivate(id) {
    await UserModel.update({ status: 'deactivated' }, { where: { user_id: id } });
    return this.findById(id);
  },

  async suspend(id) {
    await UserModel.update({ status: 'suspended' }, { where: { user_id: id } });
    return this.findById(id);
  },

  async reactivate(id) {
    await UserModel.update({ status: 'active' }, { where: { user_id: id } });
    return this.findById(id);
  },

  async assignRole(userId, roleId, assignedBy) {
    await UserRole.findOrCreate({
      where: { user_id: userId, role_id: roleId },
      defaults: { user_id: userId, role_id: roleId, assigned_by: assignedBy || null }
    });
    return this.findById(userId);
  },

  async removeRole(userId, roleId) {
    await UserRole.destroy({ where: { user_id: userId, role_id: roleId } });
    return this.findById(userId);
  },

  async incrementFailedLogin(id) {
    await UserModel.increment('failed_login_attempts', { by: 1, where: { user_id: id } });
  },

  async resetFailedLogin(id) {
    await UserModel.update(
      { failed_login_attempts: 0, locked_until: null },
      { where: { user_id: id } }
    );
  },

  async lockAccount(id, until) {
    await UserModel.update({ locked_until: until }, { where: { user_id: id } });
  },

  async updateLastLogin(id) {
    await UserModel.update({ last_login_at: new Date() }, { where: { user_id: id } });
  },

  async setVerificationToken(id, token) {
    await UserModel.update({ email_verification_token: token }, { where: { user_id: id } });
  },

  async verifyEmail(token) {
    const user = await UserModel.findOne({
      attributes: ['user_id'],
      where: {
        email_verification_token: token,
        status: { [Op.ne]: 'archived' }
      }
    });
    if (!user) return null;
    await UserModel.update(
      { is_verified: true, email_verification_token: null, status: 'active' },
      { where: { user_id: user.user_id } }
    );
    return this.findById(user.user_id);
  },

  async setResetToken(id, token, expires) {
    await UserModel.update(
      { password_reset_token: token, password_reset_expires: expires },
      { where: { user_id: id } }
    );
  },

  async findByResetToken(token) {
    const user = await UserModel.findOne({
      where: {
        password_reset_token: token,
        password_reset_expires: { [Op.gt]: sequelize.fn('NOW') },
        status: { [Op.ne]: 'archived' }
      }
    });
    return user ? user.get({ plain: true }) : null;
  },

  async getUserRoles(userId) {
    const roles = await RoleModel.findAll({
      where: { is_active: true },
      include: [{
        model: UserModel,
        attributes: [],
        where: { user_id: userId },
        through: { attributes: [] },
        required: true
      }]
    });
    return roles.map((r) => r.get({ plain: true }));
  },

  async getUserPermissions(userId) {
    const perms = await PermissionModel.findAll({
      attributes: ['name'],
      where: { is_active: true },
      include: [{
        model: RoleModel,
        attributes: [],
        where: { is_active: true },
        through: { attributes: [] },
        required: true,
        include: [{
          model: UserModel,
          attributes: [],
          where: { user_id: userId },
          through: { attributes: [] },
          required: true
        }]
      }]
    });
    return [...new Set(perms.map((p) => p.name))];
  }
};

module.exports = User;
