const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const itemsRoutes = require('./routes/items');
const claimsRoutes = require('./routes/claims');
const decisionRoutes = require('./routes/decision');
const adminRoutes = require('./routes/admin');
const volunteerRoutes = require('./routes/volunteer');
const pool = require('./config/database');
const { processAIDecisionForItem } = require('./utils/aiDecision');
const { isClaimWindowExpired } = require('./utils/aiLogic');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/claim', claimsRoutes);
app.use('/api/decision', decisionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/volunteer', volunteerRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Food Distribution API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);

  // Background sweeper to finalize expired claim windows
  setInterval(async () => {
    try {
      const [items] = await pool.execute(
        `SELECT id, status, claim_window_start 
         FROM food_items 
         WHERE status = 'available' AND claim_window_start IS NOT NULL`
      );
      for (const it of items) {
        if (isClaimWindowExpired(it.claim_window_start)) {
          const [pending] = await pool.execute(
            'SELECT COUNT(*) as cnt FROM claims WHERE item_id = ? AND status = ?',
            [it.id, 'requested']
          );
          if (pending[0].cnt > 0) {
            await processAIDecisionForItem(it.id);
          }
        }
      }
    } catch (e) {
      console.error('Background sweep error:', e);
    }
  }, 10000); // every 10 seconds
});

