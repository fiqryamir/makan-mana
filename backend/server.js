const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001; // Use port 3001 for the backend

// Middleware
app.use(cors()); // Allow requests from our frontend
app.use(express.json());

// --- DUMMY DATA ---
// We will replace this with a real Google API call later
const dummyRestaurants = [
  { id: 1, name: 'Nasi Lemak Village Park', rating: 4.4, reviews: 8500 },
  { id: 2, name: 'Restoran Yut Kee', rating: 4.1, reviews: 3200 },
  { id: 3, name: 'Burger on 16', rating: 4.8, reviews: 50 }, // Low reviews!
  { id: 4, name: 'Acme Bar & Coffee', rating: 4.2, reviews: 4100 },
];

// --- API ROUTES ---
app.get('/api/search', (req, res) => {
  console.log("Received a request at /api/search");

  // In the future, we'll get lat/lon from req.query and call Google API
  // For now, just return the dummy data

  // Your "Trust Score" logic will go here!
  const rankedRestaurants = dummyRestaurants
    .filter(r => r.reviews > 100) // Filter out places with low reviews
    .map(r => ({
      ...r,
      trustScore: r.rating * Math.log(r.reviews) // The magic formula
    }))
    .sort((a, b) => b.trustScore - a.trustScore); // Sort by highest score

  res.json(rankedRestaurants);
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});