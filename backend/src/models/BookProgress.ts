import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface BookProgressAttributes {
  id: string;
  studentId: string;
  bookId: string;
  bookTitle?: string | null;
  currentPortion: number;
  completedPortions: number;
  lastReadAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface BookProgressCreationAttributes
  extends Optional<
    BookProgressAttributes,
    'id' | 'bookTitle' | 'currentPortion' | 'completedPortions' | 'lastReadAt'
  > {}

export class BookProgress
  extends Model<BookProgressAttributes, BookProgressCreationAttributes>
  implements BookProgressAttributes
{
  declare id: string;
  declare studentId: string;
  declare bookId: string;
  declare bookTitle: string | null;
  declare currentPortion: number;
  declare completedPortions: number;
  declare lastReadAt: Date;

  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

BookProgress.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    studentId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    bookId: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    bookTitle: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    currentPortion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    completedPortions: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lastReadAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'book_progress',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['studentId', 'bookId'],
        name: 'unique_student_book_progress',
      },
    ],
  }
);

export default BookProgress;
