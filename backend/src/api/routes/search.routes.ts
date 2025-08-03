import { Router } from 'express';
import { getRankedRestaurants } from '../../controllers/search.controller';

const router = Router();
router.get('/search', getRankedRestaurants);
export default router;