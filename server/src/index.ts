import express from 'express';
import cors from 'cors';
import { UPLOADS_DIR } from './db.js';
import { seedDatabaseIfEmpty } from './seed.js';
import authRoutes from './routes/auth.js';
import classRoutes from './routes/classes.js';
import questionBankRoutes from './routes/questionBank.js';
import examRoutes from './routes/exams.js';
import homeworkRoutes from './routes/homeworks.js';
import feedRoutes from './routes/feed.js';
import studentRoutes from './routes/student.js';
import teacherRoutes from './routes/teacher.js';
import notificationsRoutes from './routes/notifications.js';
import searchRoutes from './routes/search.js';

seedDatabaseIfEmpty();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'azota-clone-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/question-bank', questionBankRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/homeworks', homeworkRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/search', searchRoutes);

app.listen(PORT, () => {
  console.log(`Azota Clone API listening on http://localhost:${PORT}`);
});
