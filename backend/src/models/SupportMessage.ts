import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface SupportMessageAttributes {
  id: string;
  userId?: string | null;
  senderName: string;
  senderEmail: string;
  senderRole: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt?: Date;
  updatedAt?: Date;
}

interface SupportMessageCreationAttributes
  extends Optional<SupportMessageAttributes, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'> {}

class SupportMessage
  extends Model<SupportMessageAttributes, SupportMessageCreationAttributes>
  implements SupportMessageAttributes
{
  declare id: string;
  declare userId: string | null;
  declare senderName: string;
  declare senderEmail: string;
  declare senderRole: string;
  declare subject: string;
  declare message: string;
  declare status: 'open' | 'resolved';

  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

SupportMessage.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    senderName: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    senderEmail: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    senderRole: {
      type: DataTypes.STRING(40),
      allowNull: false,
      defaultValue: 'student',
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('open', 'resolved'),
      allowNull: false,
      defaultValue: 'open',
    },
  },
  {
    sequelize,
    tableName: 'support_messages',
    timestamps: true,
  }
);

export default SupportMessage;
