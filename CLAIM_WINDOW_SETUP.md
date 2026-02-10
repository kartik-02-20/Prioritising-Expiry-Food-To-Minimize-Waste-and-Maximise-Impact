# 2-Minute Claim Window System - Setup Instructions

## Database Migration Required

Before using the claim window feature, you need to add the `claim_window_start` column to your database.

### Option 1: Using phpMyAdmin

1. Open phpMyAdmin: `http://localhost/phpmyadmin`
2. Select the `food_distribution` database
3. Click on the `food_items` table
4. Click on "SQL" tab
5. Run this SQL:

```sql
ALTER TABLE food_items 
ADD COLUMN claim_window_start DATETIME NULL AFTER review_deadline;

CREATE INDEX idx_claim_window_start ON food_items(claim_window_start);
```

### Option 2: Using MySQL Command Line

```bash
mysql -u root -p food_distribution < database/migration_add_claim_window.sql
```

Or run the SQL directly:

```bash
mysql -u root -p
USE food_distribution;
ALTER TABLE food_items ADD COLUMN claim_window_start DATETIME NULL AFTER review_deadline;
CREATE INDEX idx_claim_window_start ON food_items(claim_window_start);
```

## How It Works

1. **First Claim**: When the first receiver clicks "Claim" on a food item, a 2-minute countdown timer starts
2. **Multiple Claims**: During the 2-minute window, other receivers can also claim the same item
3. **Live Countdown**: All users see a live countdown timer showing remaining time (e.g., "1:45", "0:30")
4. **Window Expires**: When the timer reaches 0:00, the claim button is disabled
5. **Auto AI Decision**: The system automatically processes AI decision to assign the food item to the best receiver

## Features

- ✅ 2-minute claim window starts on first claim
- ✅ Live countdown timer updates every second
- ✅ Multiple receivers can claim during the window
- ✅ Claim button disabled when window expires
- ✅ Automatic AI decision when window closes
- ✅ Visual indicators (purple badge, pulsing when < 10 seconds)
- ✅ Claim count displayed on food cards

## Testing

1. Create a food item as a Donor
2. As a Receiver, click "Claim" on the item
3. You should see a countdown timer appear (starts at 2:00)
4. Open another browser/incognito window and log in as another Receiver
5. You should also see the countdown timer on the same item
6. Both receivers can claim the same item during the 2-minute window
7. When timer reaches 0:00, the claim button becomes disabled
8. The system automatically assigns the item to the best receiver

## Troubleshooting

- **Timer not showing**: Make sure you ran the database migration
- **Timer not updating**: Check browser console for errors
- **AI decision not running**: Check backend logs for errors
- **Claims not working**: Verify database column was added successfully


