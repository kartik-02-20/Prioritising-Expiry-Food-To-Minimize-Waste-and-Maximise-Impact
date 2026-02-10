# Database Setup Guide

## Error: Unknown database 'food_distribution'

This error means the database hasn't been created yet. Follow these steps:

## Option 1: Using MySQL Command Line (Recommended)

1. Open MySQL command line:
   - If using XAMPP: Open XAMPP Control Panel → Start MySQL → Click "Shell"
   - Or open Command Prompt and run: `mysql -u root -p`

2. Run the setup script:
   ```bash
   mysql -u root -p < database/setup_database.sql
   ```
   
   Or if no password:
   ```bash
   mysql -u root < database/setup_database.sql
   ```

3. Enter your MySQL password when prompted (or press Enter if no password)

## Option 2: Using phpMyAdmin (Easier)

1. Open phpMyAdmin in your browser:
   - Usually at: `http://localhost/phpmyadmin`

2. Click on "SQL" tab at the top

3. Copy and paste the entire contents of `database/setup_database.sql`

4. Click "Go" button

5. You should see "Database setup completed successfully!"

## Option 3: Manual Setup via phpMyAdmin

1. Open phpMyAdmin: `http://localhost/phpmyadmin`

2. Click "New" on the left sidebar to create a new database

3. Enter database name: `food_distribution`

4. Select collation: `utf8mb4_general_ci` (or leave default)

5. Click "Create"

6. Select the `food_distribution` database from the left sidebar

7. Click on "SQL" tab

8. Copy and paste the SQL from `database/schema.sql` (skip the CREATE DATABASE line)

9. Click "Go"

## Verify Database is Created

After setup, verify the database exists:

1. In phpMyAdmin, you should see `food_distribution` in the left sidebar
2. It should contain 4 tables:
   - `users`
   - `food_items`
   - `claims`
   - `audit_log`

## After Database Setup

1. Restart your backend server:
   ```bash
   cd backend
   npm start
   ```

2. Try signing up again - it should work now!

## Troubleshooting

### "Access denied" error
- Check your MySQL username and password in `backend/.env`
- Default is usually `root` with no password

### "Table already exists" error
- This is fine, it means tables were already created
- You can continue using the database

### Still getting errors?
- Make sure MySQL is running (check XAMPP Control Panel)
- Verify database name in `backend/.env` matches: `food_distribution`
- Check MySQL user has permissions to create databases


