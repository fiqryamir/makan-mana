import dotenv from 'dotenv';
// Call config() immediately, before any other application code is imported.
dotenv.config();

// Now, import the rest of your application.
import app from './src/app';

// By the time this line is read, process.env.PORT will be defined.
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});