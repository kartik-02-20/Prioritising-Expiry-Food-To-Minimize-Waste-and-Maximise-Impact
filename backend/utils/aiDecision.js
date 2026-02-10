const pool = require('../config/database');
const { calculateReceiverScore } = require('./aiLogic');

// Function to process AI decision for a single item
async function processAIDecisionForItem(itemId) {
  try {
    // Get the item
    const [items] = await pool.execute(
      'SELECT id, status FROM food_items WHERE id = ?',
      [itemId]
    );

    if (items.length === 0 || items[0].status !== 'available') {
      return; // Item doesn't exist or already processed
    }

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
      [itemId]
    );

    if (claims.length === 0) {
      return; // No claims to process
    }

    const item = items[0];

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
      ['claimed', itemId]
    );

    // Log to audit
    await pool.execute(
      'INSERT INTO audit_log (item_id, action, details) VALUES (?, ?, ?)',
      [
        itemId,
        'ai_decision_auto',
        JSON.stringify({
          winner_claim_id: winner.id,
          winner_receiver_id: winner.receiver_id,
          winner_ai_score: winner.ai_score,
          total_claims: claims.length,
          cancelled_claims: losers.length
        })
      ]
    );

    console.log(`AI decision processed automatically for item ${itemId}`);
  } catch (error) {
    console.error(`Error processing AI decision for item ${itemId}:`, error);
    throw error;
  }
}

module.exports = { processAIDecisionForItem };


