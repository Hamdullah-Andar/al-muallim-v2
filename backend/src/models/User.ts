import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

// 1. Define the attributes our User will have
export interface UserAttributes {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'student' | 'teacher' | 'admin' | 'parent';
  avatar?: string | null;
  phone?: string | null;
  parentPhone?: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  isApproved: boolean;
  emailVerificationToken?: string | null;
  emailVerificationExpires?: Date | null;
  passwordResetToken?: string | null;
  passwordResetExpires?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

// 2. Define which attributes are optional when creating a new user (id is auto-generated)
export interface UserCreationAttributes
  extends Optional<
    UserAttributes,
    | 'id'
    | 'role'
    | 'isActive'
    | 'isEmailVerified'
    | 'isApproved'
    | 'emailVerificationToken'
    | 'emailVerificationExpires'
    | 'passwordResetToken'
    | 'passwordResetExpires'
    | 'avatar'
    | 'phone'
    | 'parentPhone'
  > {}

// 3. Define the User Model class
export class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes
{
  declare id: string;
  declare name: string;
  declare email: string;
  declare password: string;
  declare role: 'student' | 'teacher' | 'admin' | 'parent';
  declare avatar: string | null;
  declare phone: string | null;
  declare parentPhone: string | null;
  declare isActive: boolean;
  declare isEmailVerified: boolean;
  declare isApproved: boolean;
  declare emailVerificationToken: string | null;
  declare emailVerificationExpires: Date | null;
  declare passwordResetToken: string | null;
  declare passwordResetExpires: Date | null;

  // Timestamps
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

// 4. Initialize the model with PostgreSQL table schema
User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('student', 'teacher', 'admin', 'parent'),
      allowNull: false,
      defaultValue: 'student',
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    parentPhone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    isEmailVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    isApproved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    emailVerificationToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    emailVerificationExpires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    passwordResetToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    passwordResetExpires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);
