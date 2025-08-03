import axios from 'axios';

// A helper function to add a delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const BASE_URL = 'https://maps.googleapis.com/maps/api/place';

export const fetchNearbyPlaces = async (lat: number, lon: number, type: string, radius: number) => {
  let allResults: any[] = [];
  let nextPageToken: string | null = null;
  let pageCount = 0;
  const maxPages = 3;

  do {
    let url;
    if (nextPageToken) {
      console.log(`Fetching page ${pageCount + 1}...`);
      url = `${BASE_URL}/nearbysearch/json?pagetoken=${nextPageToken}&key=${API_KEY}`;
      await delay(2000);
    } else {
      console.log("Fetching initial page (ranked by prominence)...");
      url = `${BASE_URL}/nearbysearch/json?location=${lat},${lon}&radius=${radius}&type=${type}&key=${API_KEY}`;
    }

    const response: any = await axios.get(url);
    const data = response.data;

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      throw new Error(`Google API error on page ${pageCount}: ${data.status} - ${data.error_message || ''}`);
    }

    allResults.push(...data.results);
    nextPageToken = data.next_page_token;
    pageCount++;

  } while (nextPageToken && pageCount < maxPages);
  
  // Return the raw, unique results
  return Array.from(new Map(allResults.map(item => [item.place_id, item])).values());
};

export const fetchPlaceDetails = async (placeId: string) => {
    const detailsUrl = `${BASE_URL}/details/json?place_id=${placeId}&fields=name,reviews&key=${API_KEY}`;
    const detailsResponse = await axios.get(detailsUrl);
    return detailsResponse.data.result.reviews || [];
};