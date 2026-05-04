import { Router } from 'express';
import { prisma } from '../db.js';

export const opportunitiesRouter = Router();

function serialize(o) {
  return { ...o, value: o.value != null ? Number(o.value) : 0 };
}

opportunitiesRouter.get('/', async (_req, res, next) => {
  try {
    const deals = await prisma.opportunity.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(deals.map(serialize));
  } catch (e) { return next(e); }
});

opportunitiesRouter.post('/', async (req, res, next) => {
  try {
    const { value, ...rest } = req.body;
    const deal = await prisma.opportunity.create({
      data: { ...rest, value: value ? BigInt(value) : 0n },
    });
    res.status(201).json(serialize(deal));
  } catch (e) { return next(e); }
});

opportunitiesRouter.put('/:id', async (req, res, next) => {
  try {
    const { id, createdAt, value, ...rest } = req.body;
    const deal = await prisma.opportunity.update({
      where: { id: req.params.id },
      data: { ...rest, ...(value !== undefined && { value: BigInt(value) }) },
    });
    res.json(serialize(deal));
  } catch (e) { return next(e); }
});

opportunitiesRouter.delete('/:id', async (req, res, next) => {
  try {
    await prisma.opportunity.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { return next(e); }
});
