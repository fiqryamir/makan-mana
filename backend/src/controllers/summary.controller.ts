import { Request, Response } from 'express';
import { fetchPlaceDetails } from '../services/google.service';
import { generateSummaryFromReviews } from '../services/openai.service';

// We keep the cache here, as it's part of the controller's logic
const summaryCache = new Map();

export const getAiSummary = async (req: Request, res: Response) => {
  const { placeId } = req.params;

  if (summaryCache.has(placeId)) {
    console.log(`[Cache HIT] for placeId: ${placeId}`);
    return res.json(summaryCache.get(placeId));
  }
  console.log(`[Cache MISS] for placeId: ${placeId}`);

  try {
    const reviews = await fetchPlaceDetails(placeId!);
    const summary = await generateSummaryFromReviews(reviews);

    summaryCache.set(placeId, summary);
    res.json(summary);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    console.error("Error in summary controller:", errorMessage);
    res.status(500).json({ error: 'Failed to generate AI summary' });
  }
};