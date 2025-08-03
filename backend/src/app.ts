import express from 'express';
import cors from 'cors';
// No longer need dotenv here
import makanRoutes from './api/routes/makan.routes';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', makanRoutes);

export default app;