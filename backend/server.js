const express = require('express');
const cors = require('cors');
require('dotenv').config(); // This loads the .env file
const axios = require('axios'); // We'll use axios to call Google
const { OpenAI } = require('openai')

const app = express();
const PORT = process.env.PORT || 3001;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// --- In-Memory Cache (Simple but effective for now) ---
const summaryCache = new Map();

app.use(cors());
app.use(express.json());

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// The main search route
app.get('/api/search', async (req, res) => {
  const { lat, lon, type = 'restaurant' } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  const baseUrl = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';
  
  // Let's use a reasonable radius. 10km is a good start for a city area.
  // 300km from your previous code is likely too large and might not be supported.
  const radius = 10000; 

  let allResults = [];
  let nextPageToken = null;
  let pageCount = 0;
  const maxPages = 3; 

  try {
    do {
      let url;
      if (nextPageToken) {
        console.log(`Fetching page ${pageCount + 1}...`);
        url = `${baseUrl}?pagetoken=${nextPageToken}&key=${apiKey}`;
        await delay(2000); 
      } else {
        console.log("Fetching initial page (ranked by prominence)...");
        // *** THE FIX IS HERE: We are using radius, NOT rankby=distance ***
        url = `${baseUrl}?location=${lat},${lon}&radius=${radius}&type=${type}&key=${apiKey}`;
      }

      const response = await axios.get(url);
      const data = response.data;
      
      // Check for errors on each page request
      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        throw new Error(`Google API error on page ${pageCount}: ${data.status}`);
      }
      
      allResults.push(...data.results);
      nextPageToken = data.next_page_token;
      pageCount++;

    } while (nextPageToken && pageCount < maxPages);

    console.log(`Total results fetched: ${allResults.length}`);
    
    // Remove duplicates that might appear across pages
    const uniqueResults = Array.from(new Map(allResults.map(item => [item.place_id, item])).values());
    console.log(`Unique results: ${uniqueResults.length}`);


    // The rest of your proven logic
    const processedRestaurants = uniqueResults.map(place => ({
      place_id: place.place_id,
      name: place.name,
      rating: place.rating || 0,
      reviews: place.user_ratings_total || 0,
      photo_ref: place.photos ? place.photos[0].photo_reference : null,
    }));

    const rankedRestaurants = processedRestaurants
      .filter(r => r.rating >= 4.0 && r.reviews > 50)
      .map(r => ({ ...r, trustScore: r.rating * Math.log(r.reviews + 1) }))
      .sort((a, b) => b.trustScore - a.trustScore);

    res.json(rankedRestaurants);

  } catch (error) {
    console.error("Error during paginated search:", error.message);
    res.status(500).json({ error: 'Failed to fetch data from Google' });
  }
});

app.get('/api/summary/:placeId', async (req, res) => {
  const { placeId } = req.params;

  // 1. Check our cache first!
  if (summaryCache.has(placeId)) {
    console.log(`[Cache HIT] for placeId: ${placeId}`);
    return res.json(summaryCache.get(placeId));
  }
  console.log(`[Cache MISS] for placeId: ${placeId}`);

  try {
    // 2. Fetch Place Details from Google (to get reviews)
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,reviews&key=${apiKey}`;
    const detailsResponse = await axios.get(detailsUrl);
    const reviews = detailsResponse.data.result.reviews;

    if (!reviews || reviews.length === 0) {
      return res.json({ summary: "No reviews available to summarize." });
    }

    // Prepare reviews text for OpenAI
    const reviewTexts = reviews.map(r => r.text).join('\n---\n');

    // 3. Call OpenAI API
    console.log("Sending reviews to OpenAI for summarization...");
    const completion = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages: [
        {
          role: "system",
          content: "You are a helpful food critic for an app called 'Makan Mana?'. Your job is to summarize restaurant reviews. Be concise. Respond with a JSON object with the following keys: 'vibe' (a short sentence under 20 words), 'pros' (a maximum of 3 bullet points), 'cons' (a maximum of 3 bullet points), and 'must_try' (a maximum of 3 dishes)."
        },
        {
          role: "user",
          content: `Here are the reviews for a restaurant:\n\n${reviewTexts}`
        }
      ],
      response_format: { type: "json_object" }, // This is the magic for getting guaranteed JSON
      max_tokens: 400
    });

    const summary = JSON.parse(completion.choices[0].message.content);

    // 4. Save to cache and send response
    summaryCache.set(placeId, summary);
    res.json(summary);

  } catch (error) {
    console.error("Error in summary endpoint:", error.message);
    res.status(500).json({ error: 'Failed to generate AI summary' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});