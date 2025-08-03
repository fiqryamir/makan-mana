import { Request, Response } from 'express';
import { fetchNearbyPlaces } from '../services/google.service';

export const getRankedRestaurants = async (req: Request, res: Response) => {
  // We use 'as string' because query parameters can be arrays, but we expect a string.
  const lat = parseFloat(req.query.lat as string);
  const lon = parseFloat(req.query.lon as string);
  const type = (req.query.type as string) || 'restaurant';

  if (!lat || !lon) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  try {
    const rawResults = await fetchNearbyPlaces(lat, lon, type, 5000);
    console.log(`Unique raw results: ${rawResults.length}`);

    const processedRestaurants = rawResults.map((place: any) => ({
      place_id: place.place_id,
      name: place.name,
      rating: place.rating || 0,
      reviews: place.user_ratings_total || 0,
      photo_ref: place.photos ? place.photos[0].photo_reference : null,
    }));

    const filteredRestaurants = processedRestaurants.filter(r => r.rating >= 4.0 && r.reviews > 50);
    console.log(`Restaurants after filtering: ${filteredRestaurants.length}`);

    const rankedRestaurants = filteredRestaurants
      .map(r => ({
        ...r,
        trustScore: r.rating * Math.log(r.reviews + 1)
      }))
      .sort((a, b) => b.trustScore - a.trustScore);

    console.log(`Final ranked restaurants to send: ${rankedRestaurants.length}`);
    res.json(rankedRestaurants);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    console.error("Error in search controller:", errorMessage);
    res.status(500).json({ error: 'Failed to fetch data' });
  }
};