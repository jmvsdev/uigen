import { Router } from 'express';
import { prisma } from '../db.js';

export const contractsRouter = Router();

function serialize(c) {
  return { ...c, monto: c.monto != null ? Number(c.monto) : 0 };
}

contractsRouter.get('/', async (_req, res, next) => {
  try {
    const contracts = await prisma.contract.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(contracts.map(serialize));
  } catch (e) { return next(e); }
});

contractsRouter.post('/', async (req, res, next) => {
  try {
    const { monto, ...rest } = req.body;
    const contract = await prisma.contract.create({
      data: { ...rest, monto: monto ? BigInt(monto) : 0n },
    });
    res.status(201).json(serialize(contract));
  } catch (e) { return next(e); }
});

contractsRouter.put('/:id', async (req, res, next) => {
  try {
    const { id, createdAt, monto, archivo, ...rest } = req.body;
    const contract = await prisma.contract.update({
      where: { id: req.params.id },
      data: { ...rest, ...(monto !== undefined && { monto: BigInt(monto) }) },
    });
    res.json(serialize(contract));
  } catch (e) { return next(e); }
});

contractsRouter.delete('/:id', async (req, res, next) => {
  try {
    await prisma.contract.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { return next(e); }
});
