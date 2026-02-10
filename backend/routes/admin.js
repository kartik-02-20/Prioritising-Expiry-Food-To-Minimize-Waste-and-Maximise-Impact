const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { getHoursUntilExpiry } = require('../utils/aiLogic');

const router = express.Router();

// All routes require admin authentication
router.use(authenticate);
router.use(authorize('admin'));

// Get all users
router.get('/users', async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, name, email, phone, role, vulnerability_score, lat, lng, created_at FROM users ORDER BY created_at DESC'
    );

    const formattedUsers = users.map(user => ({
      ...user,
      created_at: new Date(user.created_at).toISOString()
    }));

    res.json(formattedUsers);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all food items
router.get('/food', async (req, res) => {
  try {
    const [items] = await pool.execute(
      `SELECT 
        fi.*,
        u.name as donor_name,
        u.email as donor_email,
        (SELECT COUNT(*) FROM claims WHERE item_id = fi.id AND status != 'cancelled') as claim_count
      FROM food_items fi
      JOIN users u ON fi.donor_id = u.id
      ORDER BY fi.created_at DESC`
    );

    const itemsWithHours = items.map(item => ({
      ...item,
      hours_until_expiry: getHoursUntilExpiry(item.expiry_date),
      expiry_date: new Date(item.expiry_date).toISOString(),
      review_deadline: item.review_deadline ? new Date(item.review_deadline).toISOString() : null,
      created_at: new Date(item.created_at).toISOString()
    }));

    res.json(itemsWithHours);
  } catch (error) {
    console.error('Get food items error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all claims
router.get('/claims', async (req, res) => {
  try {
    const [claims] = await pool.execute(
      `SELECT 
        c.*,
        fi.title as food_title,
        fi.category,
        fi.expiry_date,
        u1.name as receiver_name,
        u1.email as receiver_email,
        u2.name as volunteer_name
      FROM claims c
      JOIN food_items fi ON c.item_id = fi.id
      JOIN users u1 ON c.receiver_id = u1.id
      LEFT JOIN users u2 ON c.volunteer_id = u2.id
      ORDER BY c.claimed_at DESC`
    );

    const formattedClaims = claims.map(claim => ({
      ...claim,
      expiry_date: claim.expiry_date ? new Date(claim.expiry_date).toISOString() : null,
      claimed_at: new Date(claim.claimed_at).toISOString()
    }));

    res.json(formattedClaims);
  } catch (error) {
    console.error('Get claims error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get audit log
router.get('/audit-log', async (req, res) => {
  try {
    const [logs] = await pool.execute(
      `SELECT 
        al.*,
        fi.title as food_title
      FROM audit_log al
      LEFT JOIN food_items fi ON al.item_id = fi.id
      ORDER BY al.created_at DESC
      LIMIT 100`
    );

    const formattedLogs = logs.map(log => ({
      ...log,
      details: typeof log.details === 'string' ? JSON.parse(log.details) : log.details,
      created_at: new Date(log.created_at).toISOString()
    }));

    res.json(formattedLogs);
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;


