import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface ClassAttributes {
  id: string;
  name: string;
  classCode: string; // <-- ADD 
  gradeLevel?: number | null;
  academicYear?: string;
  description?: string | null;
  classTeacherId?: string | null;
  scheduleDays?: string[] | null;
  scheduleTime?: string | null;
  meetingPlatform?: 'jitsi' | 'zoom' | 'meet' | null;
  meetingUrl?: string | null;
  isLiveNow?: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ClassCreationAttributes
  extends Optional<
    ClassAttributes,
    'id' | 'classCode' | 'gradeLevel' | 'academicYear' | 'description' | 'classTeacherId' | 'scheduleDays' | 'scheduleTime' | 'meetingPlatform' | 'meetingUrl' | 'isLiveNow' | 'isActive'
  > {}

export class Class
  extends Model<ClassAttributes, ClassCreationAttributes>
  implements ClassAttributes
{
  declare id: string;
  declare name: string;
  declare classCode: string; // <-- ADD 
  declare gradeLevel: number | null;
  declare academicYear: string;
  declare description: string | null;
  declare classTeacherId: string | null;
  declare scheduleDays: string[] | null;
  declare scheduleTime: string | null;
  declare meetingPlatform: 'jitsi' | 'zoom' | 'meet' | null;
  declare meetingUrl: string | null;
  declare isLiveNow: boolean;
  declare isActive: boolean;

  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Class.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    classCode: {
      type: DataTypes.STRING(6),
      allowNull: false,
      unique: true,
    },
    gradeLevel: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    academicYear: {
      type: DataTypes.STRING(20),
      defaultValue: '2026-2027',
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    classTeacherId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'SET NULL',
    },
    scheduleDays: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: [],
    },
    scheduleTime: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    meetingPlatform: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    meetingUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    isLiveNow: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'classes',
    timestamps: true,
    hooks: {
      beforeValidate: (cls) => {
        if (!cls.classCode) {
          // Generates a 6-character uppercase alphanumeric code, e.g. "K7M2P9"
          const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          let code = '';
          for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
          }
          cls.classCode = code;
        }
      },
    },
    indexes: [
      {
        unique: true,
        fields: ['name', 'academicYear'],
        name: 'unique_class_per_academic_year',
      },
      {
        unique: true,
        fields: ['classCode'],
        name: 'unique_class_code',
      },
    ],
  }
);

export default Class;
