import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface ClassBookAttributes {
  id: string;
  classId?: string | null;
  uploadedBy: string;
  title: string;
  author?: string | null;
  category: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  fileData?: string | null;
  externalUrl?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ClassBookCreationAttributes
  extends Optional<
    ClassBookAttributes,
    'id' | 'classId' | 'author' | 'category' | 'fileName' | 'mimeType' | 'fileSize' | 'fileData' | 'externalUrl'
  > {}

class ClassBook
  extends Model<ClassBookAttributes, ClassBookCreationAttributes>
  implements ClassBookAttributes
{
  public id!: string;
  public classId!: string | null;
  public uploadedBy!: string;
  public title!: string;
  public author!: string | null;
  public category!: string;
  public fileName!: string | null;
  public mimeType!: string | null;
  public fileSize!: number | null;
  public fileData!: string | null;
  public externalUrl!: string | null;

  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

ClassBook.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    classId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    uploadedBy: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    author: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    category: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'Reading',
    },
    fileName: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    mimeType: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    fileData: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    externalUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'class_books',
    timestamps: true,
  }
);

export default ClassBook;
