'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image'

// Define types for our data
type Restaurant = {
  place_id: string;
  name: string;
  rating: number;
  reviews: number;
  trustScore: number;
  photo_ref: string | null; 
};

type Summary = {
  vibe: string;
  pros: string[];
  cons: string[];
  must_try: string[];
};

export default function Home() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [status, setStatus] = useState('Getting your location...');
  const [error, setError] = useState<string | null>(null);

  // New state for the modal and summary
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);

  useEffect(() => {
    // ... (same location and fetchRestaurants logic as before)
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported by your browser.'); return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchRestaurants(pos.coords.latitude, pos.coords.longitude),
      () => setError('Location access denied.')
    );
  }, []);

  const fetchRestaurants = async (lat: number, lon: number) => {
    setStatus('Finding good places to eat...');
    try {
      const res = await fetch(`http://localhost:3001/api/search?lat=${lat}&lon=${lon}`);
      if (!res.ok) throw new Error('Server error');
      const data = await res.json();
      setRestaurants(data);
      setStatus('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setStatus('');
    }
  };

  // --- NEW: Function to handle clicking a restaurant ---
  const handleRestaurantClick = async (restaurant: Restaurant) => {
    setSelectedRestaurant(restaurant);
    setIsSummaryLoading(true);
    setSummary(null);

    try {
      const response = await fetch(`http://localhost:3001/api/summary/${restaurant.place_id}`);
      const summaryData = await response.json();
      setSummary(summaryData);
    } catch (error) {
      console.error("Failed to fetch summary", error);
    } finally {
      setIsSummaryLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedRestaurant(null);
    setSummary(null);
  };

  return (
    <main className="flex min-h-screen flex-col items-center p-6 md:p-12 bg-gray-50">
      <div className="z-10 w-full max-w-2xl font-mono text-sm">
        <h1 className="text-4xl font-bold text-center mb-8">Makan Mana?</h1>
        <div className="bg-white p-6 rounded-lg shadow-md min-h-[200px]">
          {/* ... (render content logic for status/error) ... */}
          <ul className="space-y-4">
            {restaurants.map((resto) => (
              <li key={resto.place_id} className="p-4 border rounded-md hover:bg-gray-100 cursor-pointer" onClick={() => handleRestaurantClick(resto)}>
                {resto.photo_ref && (
                  <div className="relative h-48 w-full">
                    <Image
                      // Important: You must have YOUR_GOOGLE_MAPS_API_KEY here
                      src={`https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${resto.photo_ref}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`}
                      alt={`Photo of ${resto.name}`}
                      fill // 'fill' is the modern replacement for 'layout="fill"'
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" // Helps with optimization
                      style={{ objectFit: 'cover' }} // 'objectFit' is now a style property
                      priority={restaurants.indexOf(resto) < 3} // Prioritize loading the first few images
                    />
                  </div>
                )}
                <h2 className="text-xl font-semibold">{resto.name}</h2>
                <p className="text-gray-600">Rating: {resto.rating} ★ ({resto.reviews.toLocaleString()} reviews)</p>
                <p className="text-sm font-bold text-blue-600">Trust Score: {resto.trustScore.toFixed(2)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* --- NEW: The AI Summary Modal --- */}
      {selectedRestaurant && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={closeModal}>
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold mb-2">{selectedRestaurant.name}</h2>
            {isSummaryLoading && <p>🤖 AI is generating summary...</p>}
            {summary && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg">Vibe Check:</h3>
                  <p className="italic text-gray-700">"{summary.vibe}"</p>
                </div>
                <div>
                  <h3 className="font-semibold text-lg">👍 Pros:</h3>
                  <ul className="list-disc list-inside text-green-700">{summary.pros.map((pro, i) => <li key={i}>{pro}</li>)}</ul>
                </div>
                <div>
                  <h3 className="font-semibold text-lg">👎 Cons:</h3>
                  <ul className="list-disc list-inside text-red-700">{summary.cons.map((con, i) => <li key={i}>{con}</li>)}</ul>
                </div>
                <div>
                  <h3 className="font-semibold text-lg">🍽️ Must Try:</h3>
                  <ul className="list-disc list-inside text-indigo-700">{summary.must_try.map((dish, i) => <li key={i}>{dish}</li>)}</ul>
                </div>
              </div>
            )}
            <button onClick={closeModal} className="mt-6 bg-gray-200 text-gray-800 py-2 px-4 rounded hover:bg-gray-300">Close</button>
          </div>
        </div>
      )}
    </main>
  );
}