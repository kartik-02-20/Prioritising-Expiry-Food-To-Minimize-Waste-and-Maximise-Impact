// AI Logic for Food Distribution System

/**
 * Calculate priority score for food items
 * Formula: priority_score = 0.6 * (1 / hoursUntilExpiry) + 0.3 * categoryWeight + 0.1 * qtyWeight
 */
function calculatePriorityScore(expiryDate, category, quantity) {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const hoursUntilExpiry = Math.max(1, (expiry - now) / (1000 * 60 * 60)); // At least 1 hour

  // Category weights (higher = more perishable)
  const categoryWeights = {
    'Cooked': 0.9,
    'Packaged': 0.6,
    'Canned': 0.3
  };

  // Quantity weight (normalized, higher quantity = slightly higher priority)
  const qtyWeight = Math.min(1, quantity / 100); // Normalize to 0-1

  const urgencyFactor = 1 / hoursUntilExpiry;
  const categoryWeight = categoryWeights[category] || 0.5;
  const normalizedQtyWeight = qtyWeight;

  const priorityScore = 
    0.6 * urgencyFactor + 
    0.3 * categoryWeight + 
    0.1 * normalizedQtyWeight;

  return parseFloat(priorityScore.toFixed(4));
}

/**
 * Calculate review deadline based on expiry time
 */
function calculateReviewDeadline(expiryDate) {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const hoursUntilExpiry = (expiry - now) / (1000 * 60 * 60);

  let claimWindowHours;
  if (hoursUntilExpiry <= 6) {
    claimWindowHours = 1;
  } else if (hoursUntilExpiry <= 12) {
    claimWindowHours = 2;
  } else if (hoursUntilExpiry <= 24) {
    claimWindowHours = 4;
  } else {
    claimWindowHours = Math.min(12, Math.max(6, hoursUntilExpiry * 0.25));
  }

  const reviewDeadline = new Date(now.getTime() + claimWindowHours * 60 * 60 * 1000);
  return reviewDeadline;
}

/**
 * Calculate AI score for receiver matching
 * Formula: ai_score = 0.5 * vulnerability_score + 0.3 * proximity_factor + 0.2 * claim_time_factor
 */
function calculateReceiverScore(receiver, foodItem, claimTime) {
  // Vulnerability score (0-1, default 0.5 if not set)
  const vulnerabilityScore = parseFloat(receiver.vulnerability_score) || 0.5;

  // Proximity factor (0-1, simplified - can be enhanced with actual distance calculation)
  // For now, if location exists, give slight bonus
  let proximityFactor = 0.5; // Default
  if (receiver.lat && receiver.lng) {
    proximityFactor = 0.7; // Has location data
  }

  // Claim time factor (earlier claims get higher score)
  const now = new Date();
  const claimDate = new Date(claimTime);
  const hoursSinceClaim = (now - claimDate) / (1000 * 60 * 60);
  // Earlier claims (within first hour) get higher score
  const claimTimeFactor = Math.max(0.3, 1 - (hoursSinceClaim / 24));

  const aiScore = 
    0.5 * vulnerabilityScore + 
    0.3 * proximityFactor + 
    0.2 * claimTimeFactor;

  return parseFloat(aiScore.toFixed(4));
}

/**
 * Get hours until expiry
 */
function getHoursUntilExpiry(expiryDate) {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const hours = (expiry - now) / (1000 * 60 * 60);
  return Math.max(0, Math.round(hours * 10) / 10); // Round to 1 decimal
}

/**
 * Calculate remaining seconds in claim window (2 minutes = 120 seconds)
 */
function getClaimWindowRemaining(claimWindowStart) {
  if (!claimWindowStart) return null;
  
  const now = new Date();
  const windowStart = new Date(claimWindowStart);
  const windowEnd = new Date(windowStart.getTime() + 2 * 60 * 1000); // 2 minutes
  const remaining = (windowEnd - now) / 1000; // Convert to seconds
  
  return Math.max(0, Math.round(remaining));
}

/**
 * Check if claim window has expired
 */
function isClaimWindowExpired(claimWindowStart) {
  if (!claimWindowStart) return false;
  
  const now = new Date();
  const windowStart = new Date(claimWindowStart);
  const windowEnd = new Date(windowStart.getTime() + 2 * 60 * 1000); // 2 minutes
  
  return now >= windowEnd;
}

module.exports = {
  calculatePriorityScore,
  calculateReviewDeadline,
  calculateReceiverScore,
  getHoursUntilExpiry,
  getClaimWindowRemaining,
  isClaimWindowExpired
};

