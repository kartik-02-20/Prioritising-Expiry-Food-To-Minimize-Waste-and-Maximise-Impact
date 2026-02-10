const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { getHoursUntilExpiry } = require('../utils/aiLogic');

const router = express.Router();

// Get assigned deliveries for volunteer
router.get('/deliveries', authenticate, authorize('volunteer', 'admin'), async (req, res) => {
  try {
    const volunteer_id = req.user.id;

    const [deliveries] = await pool.execute(
      `SELECT 
        c.*,
        fi.title,
        fi.description,
        fi.category,
        fi.expiry_date,
        fi.qty,
        u1.name as receiver_name,
        u1.email as receiver_email,
        u1.phone as receiver_phone,
        u2.name as donor_name,
        u2.phone as donor_phone
      FROM claims c
      JOIN food_items fi ON c.item_id = fi.id
      JOIN users u1 ON c.receiver_id = u1.id
      JOIN users u2 ON fi.donor_id = u2.id
      WHERE c.volunteer_id = ? AND c.status IN ('assigned', 'picked')
      ORDER BY c.claimed_at ASC`,
      [volunteer_id]
    );

    const formattedDeliveries = deliveries.map(delivery => ({
      ...delivery,
      hours_until_expiry: getHoursUntilExpiry(delivery.expiry_date),
      expiry_date: delivery.expiry_date ? new Date(delivery.expiry_date).toISOString() : null,
      claimed_at: new Date(delivery.claimed_at).toISOString()
    }));

    res.json(formattedDeliveries);
  } catch (error) {
    console.error('Get deliveries error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available deliveries (not yet assigned to volunteer)
router.get('/available', authenticate, authorize('volunteer', 'admin'), async (req, res) => {
  try {
    const [deliveries] = await pool.execute(
      `SELECT 
        c.*,
        fi.title,
        fi.description,
        fi.category,
        fi.expiry_date,
        fi.qty,
        u1.name as receiver_name,
        u1.email as receiver_email,
        u1.phone as receiver_phone,
        u2.name as donor_name,
        u2.phone as donor_phone
      FROM claims c
      JOIN food_items fi ON c.item_id = fi.id
      JOIN users u1 ON c.receiver_id = u1.id
      JOIN users u2 ON fi.donor_id = u2.id
      WHERE c.status = 'assigned' AND c.volunteer_id IS NULL
      ORDER BY fi.expiry_date ASC`
    );

    const formattedDeliveries = deliveries.map(delivery => ({
      ...delivery,
      hours_until_expiry: getHoursUntilExpiry(delivery.expiry_date),
      expiry_date: delivery.expiry_date ? new Date(delivery.expiry_date).toISOString() : null,
      claimed_at: new Date(delivery.claimed_at).toISOString()
    }));

    res.json(formattedDeliveries);
  } catch (error) {
    console.error('Get available deliveries error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Accept delivery
router.post('/accept/:claimId', authenticate, authorize('volunteer', 'admin'), async (req, res) => {
  try {
    const { claimId } = req.params;
    const volunteer_id = req.user.id;

    // Check if claim exists and is available
    const [claims] = await pool.execute(
      'SELECT * FROM claims WHERE id = ? AND status = ? AND volunteer_id IS NULL',
      [claimId, 'assigned']
    );

    if (claims.length === 0) {
      return res.status(404).json({ error: 'Delivery not found or already assigned' });
    }

    // Assign to volunteer
    await pool.execute(
      'UPDATE claims SET volunteer_id = ?, status = ? WHERE id = ?',
      [volunteer_id, 'picked', claimId]
    );

    // Update food item status
    const claim = claims[0];
    await pool.execute(
      'UPDATE food_items SET status = ? WHERE id = ?',
      ['picked', claim.item_id]
    );

    // Log to audit
    await pool.execute(
      'INSERT INTO audit_log (item_id, action, details) VALUES (?, ?, ?)',
      [claim.item_id, 'delivery_accepted', JSON.stringify({ claim_id: claimId, volunteer_id })]
    );

    res.json({ message: 'Delivery accepted successfully' });
  } catch (error) {
    console.error('Accept delivery error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark delivery as complete
router.post('/complete/:claimId', authenticate, authorize('volunteer', 'admin'), async (req, res) => {
  try {
    const { claimId } = req.params;
    const volunteer_id = req.user.id;

    // Check if claim exists and belongs to volunteer
    const [claims] = await pool.execute(
      'SELECT * FROM claims WHERE id = ? AND volunteer_id = ? AND status = ?',
      [claimId, volunteer_id, 'picked']
    );

    if (claims.length === 0) {
      return res.status(404).json({ error: 'Delivery not found or not in picked status' });
    }

    // Mark as completed
    await pool.execute(
      'UPDATE claims SET status = ? WHERE id = ?',
      ['completed', claimId]
    );

    // Log to audit
    const claim = claims[0];
    await pool.execute(
      'INSERT INTO audit_log (item_id, action, details) VALUES (?, ?, ?)',
      [claim.item_id, 'delivery_completed', JSON.stringify({ claim_id: claimId, volunteer_id })]
    );

    res.json({ message: 'Delivery marked as complete' });
  } catch (error) {
    console.error('Complete delivery error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;


