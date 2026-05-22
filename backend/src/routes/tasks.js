const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireProjectMember } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/tasks/dashboard — all tasks for the logged-in user across all projects
router.get('/dashboard', authenticate, async (req, res, next) => {
  try {
    const now = new Date();

    const [assigned, created, overdue, byStatus] = await Promise.all([
      // Tasks assigned to user
      prisma.task.findMany({
        where: { assigneeId: req.user.id },
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 20,
      }),

      // Tasks created by user
      prisma.task.count({ where: { createdById: req.user.id } }),

      // Overdue tasks
      prisma.task.findMany({
        where: {
          assigneeId: req.user.id,
          dueDate: { lt: now },
          status: { not: 'DONE' },
        },
        include: {
          project: { select: { id: true, name: true } },
        },
        orderBy: { dueDate: 'asc' },
      }),

      // Count by status
      prisma.task.groupBy({
        by: ['status'],
        where: { assigneeId: req.user.id },
        _count: { status: true },
      }),
    ]);

    res.json({
      assignedTasks: assigned,
      createdTasksCount: created,
      overdueTasks: overdue,
      statusBreakdown: byStatus,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks/project/:projectId — list tasks in a project
router.get('/project/:projectId', authenticate, requireProjectMember, async (req, res, next) => {
  try {
    const { status, priority, assigneeId } = req.query;
    const where = { projectId: req.params.projectId };
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks/project/:projectId — create task
router.post('/project/:projectId', authenticate, requireProjectMember, [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('description').optional().trim(),
  body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
  body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
  body('dueDate').optional().isISO8601().withMessage('Invalid date format'),
  body('assigneeId').optional().isString(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, description, status, priority, dueDate, assigneeId } = req.body;

    // Validate assignee is a project member
    if (assigneeId) {
      const isMember = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: req.params.projectId, userId: assigneeId } },
      });
      const project = await prisma.project.findUnique({ where: { id: req.params.projectId } });
      if (!isMember && project.ownerId !== assigneeId) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId: req.params.projectId,
        assigneeId: assigneeId || null,
        createdById: req.user.id,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks/:id — get single task
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Check membership
    const isMember = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: req.user.id } },
    });
    const project = await prisma.project.findUnique({ where: { id: task.projectId } });
    if (!isMember && project.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
});

// PUT /api/tasks/:id — update task
router.put('/:id', authenticate, [
  body('title').optional().trim().notEmpty(),
  body('description').optional().trim(),
  body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
  body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
  body('dueDate').optional({ nullable: true }).isISO8601(),
  body('assigneeId').optional({ nullable: true }),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Check membership
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: req.user.id } },
    });
    const project = await prisma.project.findUnique({ where: { id: task.projectId } });
    if (!member && project.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status;
    if (priority !== undefined) updateData.priority = priority;
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
    if (assigneeId !== undefined) updateData.assigneeId = assigneeId || null;

    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data: updateData,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.json({ task: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tasks/:id — delete task (Admin or creator)
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Only admin or creator can delete
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: req.user.id } },
    });
    const project = await prisma.project.findUnique({ where: { id: task.projectId } });

    const isAdmin = member?.role === 'ADMIN' || project?.ownerId === req.user.id;
    const isCreator = task.createdById === req.user.id;

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ error: 'Only admins or task creators can delete tasks' });
    }

    await prisma.task.delete({ where: { id: req.params.id } });
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
