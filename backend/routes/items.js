const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { calculatePriorityScore, calculateReviewDeadline, getHoursUntilExpiry, getClaimWindowRemaining, isClaimWindowExpired } = require('../utils/aiLogic');
const { processAIDecisionForItem } = require('../utils/aiDecision');

const router = express.Router();

// Get all available food items (sorted by priority)
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    
    // First, mark expired items as expired
    await pool.execute(
      `UPDATE food_items 
       SET status = 'expired' 
       WHERE status = 'available' 
       AND expiry_date < ?`,
      [now]
    );

    // Get only non-expired available items
    const [items] = await pool.execute(
      `SELECT 
        fi.*,
        u.name as donor_name,
        u.email as donor_email,
        u.phone as donor_phone,
        (SELECT COUNT(*) FROM claims WHERE item_id = fi.id AND status IN ('requested', 'assigned')) as claim_count
      FROM food_items fi
      JOIN users u ON fi.donor_id = u.id
      WHERE fi.status = 'available'
      AND fi.expiry_date >= ?
      ORDER BY fi.priority_score DESC, fi.expiry_date ASC`,
      [now]
    );
    // If any item has an expired claim window, process AI decision now
    for (const it of items) {
      const expired = isClaimWindowExpired(it.claim_window_start);
      if (expired && it.status === 'available') {
        try {
          const [pending] = await pool.execute(
            'SELECT COUNT(*) as cnt FROM claims WHERE item_id = ? AND status = ?',
            [it.id, 'requested']
          );
          if (pending[0].cnt > 0) {
            await processAIDecisionForItem(it.id);
          }
        } catch (e) {
          console.error('Auto AI decision error:', e);
        }
      }
    }

    // Add hours until expiry and claim window info
    const itemsWithHours = items.map(item => {
      const claimWindowRemaining = getClaimWindowRemaining(item.claim_window_start);
      const claimWindowExpired = isClaimWindowExpired(item.claim_window_start);
      
      return {
        ...item,
        hours_until_expiry: getHoursUntilExpiry(item.expiry_date),
        expiry_date: new Date(item.expiry_date).toISOString(),
        review_deadline: item.review_deadline ? new Date(item.review_deadline).toISOString() : null,
        claim_window_start: item.claim_window_start ? new Date(item.claim_window_start).toISOString() : null,
        claim_window_remaining: claimWindowRemaining,
        claim_window_expired: claimWindowExpired,
        created_at: new Date(item.created_at).toISOString()
      };
    });

    res.json(itemsWithHours);
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add new food item (Donor only)
router.post('/', authenticate, authorize('donor', 'admin'), async (req, res) => {
  try {
    const { title, description, qty, category, expiry_date } = req.body;
    const donor_id = req.user.id;

    if (!title || !qty || !category || !expiry_date) {
      return res.status(400).json({ error: 'Title, quantity, category, and expiry date are required' });
    }

    // Calculate AI priority score
    const priority_score = calculatePriorityScore(expiry_date, category, qty);
    
    // Calculate review deadline
    const review_deadline = calculateReviewDeadline(expiry_date);

    // Insert food item
    const [result] = await pool.execute(
      `INSERT INTO food_items 
        (donor_id, title, description, qty, category, expiry_date, review_deadline, priority_score, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'available')`,
      [donor_id, title, description || '', qty, category, expiry_date, review_deadline, priority_score]
    );

    // Log to audit
    await pool.execute(
      'INSERT INTO audit_log (item_id, action, details) VALUES (?, ?, ?)',
      [result.insertId, 'item_created', JSON.stringify({ donor_id, title, priority_score })]
    );

    // Get created item
    const [items] = await pool.execute(
      'SELECT * FROM food_items WHERE id = ?',
      [result.insertId]
    );

    const item = items[0];
    res.status(201).json({
      ...item,
      hours_until_expiry: getHoursUntilExpiry(item.expiry_date),
      expiry_date: new Date(item.expiry_date).toISOString(),
      review_deadline: new Date(item.review_deadline).toISOString(),
      created_at: new Date(item.created_at).toISOString()
    });
  } catch (error) {
    console.error('Add item error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get food items by donor
router.get('/my-items', authenticate, authorize('donor', 'admin'), async (req, res) => {
  try {
    const donor_id = req.user.id;

    const [items] = await pool.execute(
      `SELECT 
        fi.*,
        (SELECT COUNT(*) FROM claims WHERE item_id = fi.id AND status != 'cancelled') as claim_count
      FROM food_items fi
      WHERE fi.donor_id = ?
      ORDER BY fi.created_at DESC`,
      [donor_id]
    );
    // Process any expired claim windows so donor sees updated status
    for (const it of items) {
      const expired = isClaimWindowExpired(it.claim_window_start);
      if (expired && it.status === 'available') {
        try {
          const [pending] = await pool.execute(
            'SELECT COUNT(*) as cnt FROM claims WHERE item_id = ? AND status = ?',
            [it.id, 'requested']
          );
          if (pending[0].cnt > 0) {
            await processAIDecisionForItem(it.id);
          }
        } catch (e) {
          console.error('Auto AI decision (donor view) error:', e);
        }
      }
    }

    const itemsWithHours = items.map(item => ({
      ...item,
      hours_until_expiry: getHoursUntilExpiry(item.expiry_date),
      expiry_date: new Date(item.expiry_date).toISOString(),
      review_deadline: item.review_deadline ? new Date(item.review_deadline).toISOString() : null,
      created_at: new Date(item.created_at).toISOString()
    }));

    res.json(itemsWithHours);
  } catch (error) {
    console.error('Get my items error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

