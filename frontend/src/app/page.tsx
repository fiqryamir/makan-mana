'use client'; // This marks the component as a Client Component

import { useState, useEffect } from 'react';

// Define a type for our restaurant data for TypeScript
type Restaurant = {
  id: number;
  name: string;
  rating: number;
  reviews: number;
  trustScore: number;
};

export default function Home() {
  // State to hold our list of restaurants
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // useEffect hook to fetch data when the component loads
  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        // Our backend is running on port 3001
        const response = await fetch('http://localhost:3001/api/search');
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const data = await response.json();
        setRestaurants(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, []); // The empty array [] means this effect runs once on mount

  return (
    <main className="flex min-h-screen flex-col items-center p-12 bg-gray-50">
      <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm">
        <h1 className="text-4xl font-bold text-center mb-8">Makan Mana?</h1>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          {loading && <p>Finding good places to eat...</p>}
          {error && <p className="text-red-500">Error: {error}</p>}
          
          {!loading && !error && (
            <ul className="space-y-4">
              {restaurants.map((resto) => (
                <li key={resto.id} className="p-4 border rounded-md hover:bg-gray-100">
                  <h2 className="text-xl font-semibold">{resto.name}</h2>
                  <p className="text-gray-600">
                    Rating: {resto.rating} ★ ({resto.reviews.toLocaleString()} reviews)
                  </p>
                  <p className="text-sm font-bold text-blue-600">
                    Trust Score: {resto.trustScore.toFixed(2)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}