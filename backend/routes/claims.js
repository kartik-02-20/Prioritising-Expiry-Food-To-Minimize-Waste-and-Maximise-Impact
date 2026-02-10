const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { isClaimWindowExpired } = require('../utils/aiLogic');

const router = express.Router();

// Submit a claim (Receiver only)
router.post('/', authenticate, authorize('receiver', 'admin'), async (req, res) => {
  try {
    const { item_id, people_needed, reason, delivery_mode } = req.body;
    const receiver_id = req.user.id;

    if (!item_id || !people_needed || !delivery_mode) {
      return res.status(400).json({ error: 'Item ID, people needed, and delivery mode are required' });
    }

    // Check if item exists, is available, and not expired
    const now = new Date();
    const [items] = await pool.execute(
      'SELECT * FROM food_items WHERE id = ? AND status = ? AND expiry_date >= ?',
      [item_id, 'available', now]
    );

    if (items.length === 0) {
      // Check if item exists but is expired
      const [expiredCheck] = await pool.execute(
        'SELECT * FROM food_items WHERE id = ?',
        [item_id]
      );
      
      if (expiredCheck.length === 0) {
        return res.status(404).json({ error: 'Food item not found' });
      }
      
      if (expiredCheck[0].expiry_date < now) {
        // Mark as expired
        await pool.execute(
          'UPDATE food_items SET status = ? WHERE id = ?',
          ['expired', item_id]
        );
        return res.status(400).json({ error: 'This food item has expired and cannot be claimed' });
      }
      
      return res.status(400).json({ error: 'Food item is not available for claiming' });
    }

    // Check if receiver already claimed this item
    const [existingClaims] = await pool.execute(
      'SELECT id FROM claims WHERE item_id = ? AND receiver_id = ? AND status != ?',
      [item_id, receiver_id, 'cancelled']
    );

    if (existingClaims.length > 0) {
      return res.status(400).json({ error: 'You have already claimed this item' });
    }

    // Check if claim window has expired
    const item = items[0];
    if (item.claim_window_start && isClaimWindowExpired(item.claim_window_start)) {
      return res.status(400).json({ error: 'The claim window for this item has expired' });
    }

    // Check if this is the first claim (start the 2-minute window)
    const [existingClaimsCount] = await pool.execute(
      'SELECT COUNT(*) as count FROM claims WHERE item_id = ? AND status IN (?, ?)',
      [item_id, 'requested', 'assigned']
    );

    const isFirstClaim = existingClaimsCount[0].count === 0;

    // If first claim, set claim_window_start
    if (isFirstClaim) {
      await pool.execute(
        'UPDATE food_items SET claim_window_start = ? WHERE id = ?',
        [now, item_id]
      );
    }

    // Create claim
    const [result] = await pool.execute(
      `INSERT INTO claims (item_id, receiver_id, people_needed, reason, delivery_mode, status)
      VALUES (?, ?, ?, ?, ?, 'requested')`,
      [item_id, receiver_id, people_needed, reason || '', delivery_mode]
    );

    // Log to audit
    await pool.execute(
      'INSERT INTO audit_log (item_id, action, details) VALUES (?, ?, ?)',
      [item_id, 'claim_submitted', JSON.stringify({ claim_id: result.insertId, receiver_id, is_first_claim: isFirstClaim })]
    );

    // Note: AI decision will be automatically processed when claim window expires
    // This is checked in the items API endpoint

    res.status(201).json({
      message: 'Claim submitted successfully',
      claim_id: result.insertId
    });
  } catch (error) {
    console.error('Submit claim error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get claims for a receiver
router.get('/my-claims', authenticate, authorize('receiver', 'admin'), async (req, res) => {
  try {
    const receiver_id = req.user.id;

    const [claims] = await pool.execute(
      `SELECT 
        c.*,
        fi.title,
        fi.description,
        fi.category,
        fi.expiry_date,
        fi.qty,
        u.name as donor_name
      FROM claims c
      JOIN food_items fi ON c.item_id = fi.id
      JOIN users u ON fi.donor_id = u.id
      WHERE c.receiver_id = ?
      ORDER BY c.claimed_at DESC`,
      [receiver_id]
    );

    const formattedClaims = claims.map(claim => ({
      ...claim,
      expiry_date: claim.expiry_date ? new Date(claim.expiry_date).toISOString() : null,
      claimed_at: new Date(claim.claimed_at).toISOString()
    }));

    res.json(formattedClaims);
  } catch (error) {
    console.error('Get my claims error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

