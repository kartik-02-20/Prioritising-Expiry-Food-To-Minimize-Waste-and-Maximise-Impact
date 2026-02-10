const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { calculateReceiverScore } = require('../utils/aiLogic');

const router = express.Router();

// Run AI decision for pending claims
router.post('/run', authenticate, authorize('admin'), async (req, res) => {
  try {
    // Get all food items with pending claims that have passed review deadline
    const now = new Date();
    const [items] = await pool.execute(
      `SELECT id, review_deadline, status 
      FROM food_items 
      WHERE status = 'available' 
      AND review_deadline <= ?
      AND id IN (SELECT DISTINCT item_id FROM claims WHERE status = 'requested')`,
      [now]
    );

    let processedCount = 0;
    const results = [];

    for (const item of items) {
      // Get all pending claims for this item
      const [claims] = await pool.execute(
        `SELECT 
          c.*,
          u.vulnerability_score,
          u.lat,
          u.lng
        FROM claims c
        JOIN users u ON c.receiver_id = u.id
        WHERE c.item_id = ? AND c.status = 'requested'
        ORDER BY c.claimed_at ASC`,
        [item.id]
      );

      if (claims.length === 0) continue;

      // Calculate AI score for each claim
      const claimsWithScores = claims.map(claim => ({
        ...claim,
        ai_score: calculateReceiverScore(
          {
            vulnerability_score: claim.vulnerability_score,
            lat: claim.lat,
            lng: claim.lng
          },
          item,
          claim.claimed_at
        )
      }));

      // Sort by AI score (highest first)
      claimsWithScores.sort((a, b) => b.ai_score - a.ai_score);

      // Assign winner
      const winner = claimsWithScores[0];
      const losers = claimsWithScores.slice(1);

      // Update winner claim
      await pool.execute(
        'UPDATE claims SET status = ?, ai_score = ? WHERE id = ?',
        ['assigned', winner.ai_score, winner.id]
      );

      // Cancel loser claims
      if (losers.length > 0) {
        await pool.execute(
          `UPDATE claims SET status = 'cancelled' WHERE id IN (${losers.map(() => '?').join(',')})`,
          losers.map(l => l.id)
        );
      }

      // Update food item status
      await pool.execute(
        'UPDATE food_items SET status = ? WHERE id = ?',
        ['claimed', item.id]
      );

      // Log to audit
      await pool.execute(
        'INSERT INTO audit_log (item_id, action, details) VALUES (?, ?, ?)',
        [
          item.id,
          'ai_decision',
          JSON.stringify({
            winner_claim_id: winner.id,
            winner_receiver_id: winner.receiver_id,
            winner_ai_score: winner.ai_score,
            total_claims: claims.length,
            cancelled_claims: losers.length
          })
        ]
      );

      processedCount++;
      results.push({
        item_id: item.id,
        winner_claim_id: winner.id,
        winner_ai_score: winner.ai_score,
        total_claims: claims.length
      });
    }

    res.json({
      message: `AI decision processed for ${processedCount} item(s)`,
      processed: processedCount,
      results
    });
  } catch (error) {
    console.error('AI decision error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;


