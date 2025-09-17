import dotenv from 'dotenv';
import app from './src/app.js';
import connectDb from './src/db/db.js';

dotenv.config();

connectDb()

const PORT = process.env.BACKEND_URL || 5000;

app.listen(PORT, () => {
    console.log(`server is running on port ${PORT}`);
})