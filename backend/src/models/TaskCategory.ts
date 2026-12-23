import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export type CatalogScope = 'both' | 'class' | 'personal';

export interface TaskCategoryAttributes {
  id: string;
  name: string;
  allowCustomTitle: boolean;
  scope: CatalogScope;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TaskCategoryCreationAttributes
  extends Optional<
    TaskCategoryAttributes,
    'id' | 'allowCustomTitle' | 'scope' | 'isActive' | 'createdAt' | 'updatedAt'
  > {}

export class TaskCategory
  extends Model<TaskCategoryAttributes, TaskCategoryCreationAttributes>
  implements TaskCategoryAttributes
{
  declare id: string;
  declare name: string;
  declare allowCustomTitle: boolean;
  declare scope: CatalogScope;
  declare isActive: boolean;

  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

TaskCategory.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: true,
    },
    allowCustomTitle: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    scope: {
      type: DataTypes.ENUM('both', 'class', 'personal'),
      allowNull: false,
      defaultValue: 'both',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    tableName: 'task_categories',
    timestamps: true,
  }
);

export default TaskCategory;
