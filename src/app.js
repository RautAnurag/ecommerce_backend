import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

const app = express();

/* Routes */
import authRoutes from './routes/auth.routes.js';


app.use(cors({
  origin: 'http://localhost:3000', 
  credentials: true, 
}));
app.use(express.json({ limit: "16kb" })); // user for json data limit 16kb
app.use(express.urlencoded({ extended: true, limit: "16kb" })); // Agar url se data aye to wo bhi read kar sake
app.use(express.static('public')); // For static files
app.use(cookieParser()); // for cookies

/* Using Routes */
app.use('/api/auth', authRoutes);


app.get('/', (req, res) => {
  res.send('Hello World');
})

export default app;
