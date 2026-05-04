import { Router } from 'express';
import { prisma } from '../db.js';

export const activitiesRouter = Router();

activitiesRouter.get('/', async (req, res, next) => {
  try {
    const where = {};
    if (req.query.contactId) where.contactId = req.query.contactId;
    if (req.query.dealId)    where.dealId    = req.query.dealId;
    const activities = await prisma.activity.findMany({
      where,
      orderBy: { date: 'desc' },
    });
    res.json(activities);
  } catch (e) { return next(e); }
});

activitiesRouter.post('/', async (req, res, next) => {
  try {
    const { id, ...rest } = req.body;
    const activity = await prisma.activity.create({ data: rest });
    res.status(201).json(activity);
  } catch (e) { return next(e); }
});
