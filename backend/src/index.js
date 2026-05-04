import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { contactsRouter }      from './routes/contacts.js';
import { opportunitiesRouter } from './routes/opportunities.js';
import { contractsRouter }     from './routes/contracts.js';
import { activitiesRouter }    from './routes/activities.js';
import { authRouter }          from './routes/auth.js';
import { authMiddleware }      from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

// Pública
app.use('/api/auth', authRouter);
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Protegidas con JWT
app.use('/api/contacts',      authMiddleware, contactsRouter);
app.use('/api/opportunities', authMiddleware, opportunitiesRouter);
app.use('/api/contracts',     authMiddleware, contractsRouter);
app.use('/api/activities',    authMiddleware, activitiesRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => console.log(`Backend listening on :${PORT}`));
