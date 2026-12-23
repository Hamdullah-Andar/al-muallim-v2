import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export type TrackingType = 'checkbox' | 'counter' | 'percentage' | 'prayer_5' | 'reading';

export interface TaskTemplateAttributes {
  id: string;
  categoryId: string;
  title: string;
  trackingType: TrackingType;
  defaultTarget: number;
  unit?: string | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TaskTemplateCreationAttributes
  extends Optional<
    TaskTemplateAttributes,
    'id' | 'trackingType' | 'defaultTarget' | 'unit' | 'isActive' | 'createdAt' | 'updatedAt'
  > {}

export class TaskTemplate
  extends Model<TaskTemplateAttributes, TaskTemplateCreationAttributes>
  implements TaskTemplateAttributes
{
  declare id: string;
  declare categoryId: string;
  declare title: string;
  declare trackingType: TrackingType;
  declare defaultTarget: number;
  declare unit: string | null;
  declare isActive: boolean;

  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

TaskTemplate.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'task_categories',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    trackingType: {
      type: DataTypes.ENUM('checkbox', 'counter', 'percentage', 'prayer_5', 'reading'),
      allowNull: false,
      defaultValue: 'checkbox',
    },
    defaultTarget: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    unit: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    tableName: 'task_templates',
    timestamps: true,
  }
);

export default TaskTemplate;
