import { Router } from 'express';
import { getRankedRestaurants } from '../../controllers/search.controller';
import { getAiSummary } from '../../controllers/summary.controller';

const router = Router();

// Defines the GET /api/search route
router.get('/search', getRankedRestaurants);

// Defines the GET /api/summary/:placeId route
router.get('/summary/:placeId', getAiSummary);

export default router;