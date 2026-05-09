const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { pingMLService } = require('./services/pythonService');

connectDB();

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/chats', require('./routes/chatRoutes'));
app.use('/api/pdf', require('./routes/pdfRoutes'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('[ENV] PYTHON_SERVICE_URL:', process.env.PYTHON_SERVICE_URL);

  // ping AFTER server starts — env is guaranteed loaded by this point
  pingMLService();
  setInterval(pingMLService, 10 * 60 * 1000);
});