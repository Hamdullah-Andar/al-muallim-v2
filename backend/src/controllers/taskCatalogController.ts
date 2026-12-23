import { Response } from 'express';
import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { TaskCategory, TaskTemplate } from '../models';

const VALID_TRACKING_TYPES = ['checkbox', 'counter', 'percentage', 'prayer_5', 'reading'] as const;

let tablesSynced = false;

export async function ensureCatalogTables() {
  if (tablesSynced) return;
  await TaskCategory.sync();
  await TaskTemplate.sync();
  await sequelize
    .query(`ALTER TYPE "enum_task_templates_trackingType" ADD VALUE IF NOT EXISTS 'prayer_5';`)
    .catch(() => {});
  await sequelize
    .query(`ALTER TYPE "enum_task_templates_trackingType" ADD VALUE IF NOT EXISTS 'reading';`)
    .catch(() => {});
  tablesSynced = true;
}

/**
 * GET /api/task-catalog
 */
export const getTaskCatalog = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureCatalogTables();

    const { scope, includeInactive } = req.query;
    const isAdmin = req.user?.role === 'admin' && includeInactive === 'true';

    const catWhere: any = {};
    if (!isAdmin) catWhere.isActive = true;
    if (scope === 'class' || scope === 'personal') {
      catWhere.scope = { [Op.in]: ['both', scope] };
    }

    const categories = await TaskCategory.findAll({
      where: catWhere,
      include: [
        {
          model: TaskTemplate,
          as: 'templates',
          where: isAdmin ? undefined : { isActive: true },
          required: false,
        },
      ],
      order: [
        ['createdAt', 'ASC'],
        [{ model: TaskTemplate, as: 'templates' }, 'createdAt', 'ASC'],
      ],
    });

    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching task catalog:', error);
    res.status(500).json({ success: false, message: 'Failed to load task catalog' });
  }
};

/**
 * POST /api/task-catalog/categories (Admin)
 */
export const createTaskCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, allowCustomTitle, scope } = req.body;
    if (!name || !String(name).trim()) {
      res.status(400).json({ success: false, message: 'Category name is required' });
      return;
    }

    const existing = await TaskCategory.findOne({
      where: { name: { [Op.iLike]: String(name).trim() } },
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'Category already exists' });
      return;
    }

    const cat = await TaskCategory.create({
      name: String(name).trim(),
      allowCustomTitle: Boolean(allowCustomTitle),
      scope: scope === 'class' || scope === 'personal' ? scope : 'both',
      isActive: true,
    });

    res.status(201).json({ success: true, message: 'Category created', data: cat });
  } catch (error) {
    console.error('Error creating task category:', error);
    res.status(500).json({ success: false, message: 'Failed to create category' });
  }
};

/**
 * PATCH /api/task-catalog/categories/:id (Admin)
 */
export const updateTaskCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, allowCustomTitle, scope, isActive } = req.body;

    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid category ID' });
      return;
    }

    const cat = await TaskCategory.findByPk(id);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    await cat.update({
      name: name !== undefined ? String(name).trim() : cat.name,
      allowCustomTitle:
        allowCustomTitle !== undefined ? Boolean(allowCustomTitle) : cat.allowCustomTitle,
      scope:
        scope === 'both' || scope === 'class' || scope === 'personal' ? scope : cat.scope,
      isActive: isActive !== undefined ? Boolean(isActive) : cat.isActive,
    });

    res.status(200).json({ success: true, message: 'Category updated', data: cat });
  } catch (error) {
    console.error('Error updating task category:', error);
    res.status(500).json({ success: false, message: 'Failed to update category' });
  }
};

/**
 * DELETE /api/task-catalog/categories/:id (Admin)
 */
export const deleteTaskCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid category ID' });
      return;
    }

    const cat = await TaskCategory.findByPk(id);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    await TaskTemplate.destroy({ where: { categoryId: id } });
    await cat.destroy();

    res.status(200).json({ success: true, message: `Category "${cat.name}" deleted` });
  } catch (error) {
    console.error('Error deleting task category:', error);
    res.status(500).json({ success: false, message: 'Failed to delete category' });
  }
};

/**
 * POST /api/task-catalog/templates (Admin)
 */
export const createTaskTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { categoryId, title, trackingType, defaultTarget, unit } = req.body;
    if (!categoryId || !title || !String(title).trim()) {
      res.status(400).json({ success: false, message: 'categoryId and title are required' });
      return;
    }

    const cat = await TaskCategory.findByPk(categoryId);
    if (!cat) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    const resolvedTracking = VALID_TRACKING_TYPES.includes(trackingType)
      ? trackingType
      : 'checkbox';

    const tpl = await TaskTemplate.create({
      categoryId,
      title: String(title).trim(),
      trackingType: resolvedTracking,
      defaultTarget: Number(defaultTarget) || (resolvedTracking === 'percentage' ? 0 : 1),
      unit: unit ? String(unit).trim() : null,
      isActive: true,
    });

    res.status(201).json({ success: true, message: 'Task title added', data: tpl });
  } catch (error) {
    console.error('Error creating task template:', error);
    res.status(500).json({ success: false, message: 'Failed to add task title' });
  }
};

/**
 * PATCH /api/task-catalog/templates/:id (Admin)
 */
export const updateTaskTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, trackingType, defaultTarget, unit, isActive } = req.body;
    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid template ID' });
      return;
    }

    const tpl = await TaskTemplate.findByPk(id);
    if (!tpl) {
      res.status(404).json({ success: false, message: 'Task title not found' });
      return;
    }

    await tpl.update({
      title: title !== undefined ? String(title).trim() : tpl.title,
      trackingType: VALID_TRACKING_TYPES.includes(trackingType)
        ? trackingType
        : tpl.trackingType,
      defaultTarget: defaultTarget !== undefined ? Number(defaultTarget) : tpl.defaultTarget,
      unit: unit !== undefined ? (unit ? String(unit).trim() : null) : tpl.unit,
      isActive: isActive !== undefined ? Boolean(isActive) : tpl.isActive,
    });

    res.status(200).json({ success: true, message: 'Task title updated', data: tpl });
  } catch (error) {
    console.error('Error updating task template:', error);
    res.status(500).json({ success: false, message: 'Failed to update task title' });
  }
};

/**
 * DELETE /api/task-catalog/templates/:id (Admin)
 */
export const deleteTaskTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid template ID' });
      return;
    }

    const tpl = await TaskTemplate.findByPk(id);
    if (!tpl) {
      res.status(404).json({ success: false, message: 'Task title not found' });
      return;
    }

    await tpl.destroy();
    res.status(200).json({ success: true, message: `Task "${tpl.title}" deleted` });
  } catch (error) {
    console.error('Error deleting task template:', error);
    res.status(500).json({ success: false, message: 'Failed to delete task title' });
  }
};
