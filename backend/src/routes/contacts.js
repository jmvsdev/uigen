import { Router } from 'express';
import { prisma } from '../db.js';

export const contactsRouter = Router();

function serialize(c) {
  return { ...c, budgetMx: c.budgetMx != null ? Number(c.budgetMx) : null };
}

contactsRouter.get('/', async (_req, res, next) => {
  try {
    const contacts = await prisma.contact.findMany({ orderBy: { consecutivo: 'asc' } });
    res.json(contacts.map(serialize));
  } catch (e) { return next(e); }
});

contactsRouter.post('/', async (req, res, next) => {
  try {
    const { budgetMx, ...rest } = req.body;
    const contact = await prisma.contact.create({
      data: { ...rest, budgetMx: budgetMx ? BigInt(budgetMx) : null },
    });
    res.status(201).json(serialize(contact));
  } catch (e) { return next(e); }
});

contactsRouter.put('/:id', async (req, res, next) => {
  try {
    const { id, createdAt, budgetMx, ...rest } = req.body;
    const contact = await prisma.contact.update({
      where: { id: req.params.id },
      data: { ...rest, budgetMx: budgetMx ? BigInt(budgetMx) : null },
    });
    res.json(serialize(contact));
  } catch (e) { return next(e); }
});

contactsRouter.delete('/:id', async (req, res, next) => {
  try {
    await prisma.contact.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { return next(e); }
});
