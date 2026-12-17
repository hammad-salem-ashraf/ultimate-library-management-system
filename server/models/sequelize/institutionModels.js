const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Department = sequelize.define('Department', {
    department_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT },
    head_of_department: { type: DataTypes.STRING(100) },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'departments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const AcademicYear = sequelize.define('AcademicYear', {
    academic_year_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    end_date: { type: DataTypes.DATEONLY, allowNull: false },
    is_current: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, {
    tableName: 'academic_years',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Course = sequelize.define('Course', {
    course_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    department_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'courses',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Student = sequelize.define('Student', {
    student_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    student_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    department_id: { type: DataTypes.INTEGER.UNSIGNED },
    course_id: { type: DataTypes.INTEGER.UNSIGNED },
    academic_year_id: { type: DataTypes.INTEGER.UNSIGNED },
    enrollment_date: { type: DataTypes.DATEONLY },
    expected_graduation: { type: DataTypes.DATEONLY },
    level: { type: DataTypes.STRING(20) },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'students',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const Staff = sequelize.define('Staff', {
    staff_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    employee_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    department_id: { type: DataTypes.INTEGER.UNSIGNED },
    position: { type: DataTypes.STRING(100) },
    employment_type: { type: DataTypes.ENUM('lecturer', 'other_staff'), allowNull: false },
    hire_date: { type: DataTypes.DATEONLY },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'staff',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return { Department, AcademicYear, Course, Student, Staff };
};
