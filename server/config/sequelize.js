require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'ultimate_library',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    dialect: 'mysql',
    dialectOptions: {
      charset: 'utf8mb4'
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    define: {
      underscored: true,
      freezeTableName: true
    },
    logging: process.env.SEQUELIZE_LOG === 'true' ? (msg) => console.log('[Sequelize]', msg) : false
  }
);

async function testSequelizeConnection() {
  try {
    await sequelize.authenticate();
    console.log('[Sequelize] Connected to MySQL:', process.env.DB_NAME || 'ultimate_library');
    return true;
  } catch (err) {
    console.error('[Sequelize] Connection failed:', err.message);
    return false;
  }
}

module.exports = {
  sequelize,
  Sequelize,
  testSequelizeConnection
};
