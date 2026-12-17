import './env';
import { Sequelize } from 'sequelize';
import pg from 'pg';

const useSsl = process.env.DB_SSL === 'true';
const dialectOptions = useSsl
  ? {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    }
  : undefined;

const commonOptions = {
  dialect: 'postgres' as const,
  dialectModule: pg,
  logging: false,
  dialectOptions,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
};

export const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, commonOptions)
  : new Sequelize(
      process.env.DB_NAME || 'al_muallim_db',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASSWORD || '123456',
      {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        ...commonOptions,
      }
    );

export const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ PostgreSQL connected successfully via Sequelize!');

    const shouldAlter =
      process.env.DB_SYNC_ALTER === 'true' ||
      (process.env.NODE_ENV !== 'production' && process.env.DB_SYNC_ALTER !== 'false');

    if (shouldAlter) {
      await sequelize.sync({ alter: true });
      console.log('📦 Database tables synchronized (alter) successfully!');
    } else if (!process.env.VERCEL) {
      await sequelize.sync();
      console.log('📦 Database tables verified successfully!');
    }
  } catch (error) {
    console.error('❌ Unable to connect to PostgreSQL database:', error);
  }
};
