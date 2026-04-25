const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const http = require('http'); // NEW
const socketIo = require('socket.io'); // NEW

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app); // Wrap app in HTTP server
const io = socketIo(server, { // Initialize Socket.IO
  cors: {
    origin: '*', // In production, replace with frontend URL (e.g., http://localhost:5173)
    methods: ['GET', 'POST']
  }
});

// Import socket logic and pass `io` instance to it
require('./socket')(io);

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// 1. Set Security HTTP headers
app.use(helmet());

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 2. Data Sanitization against NoSQL query injection
// const mongoSanitize = require('express-mongo-sanitize');
// app.use(mongoSanitize());

// 3. Rate Limiting: Limit requests from same API
const limiter = rateLimit({
  max: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
  windowMs: 15 * 60 * 1000,
  message: 'Too many requests from this IP, please try again in 15 minutes!'
});
app.use('/api', limiter); // Apply rate limiter to all /api routes

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/health', require('./routes/healthRoutes'));
app.use('/api/prescriptions', require('./routes/prescriptionRoutes'));

// Basic Test Route
app.get('/', (req, res) => res.send('API is running...'));

// Error handling middleware
app.use(require('./middleware/errorMiddleware').errorHandler);

const PORT = process.env.PORT || 5000;
// Note: Use server.listen instead of app.listen for Socket.io
server.listen(PORT, () => console.log(`Server & WebSocket running on port ${PORT}`));