# Quick Setup Guide

## Prerequisites
- Node.js (v14+)
- MySQL (XAMPP recommended)
- npm or yarn

## Step-by-Step Setup

### 1. Database Setup (5 minutes)

1. Start MySQL (via XAMPP or your MySQL service)
2. Open MySQL command line or phpMyAdmin
3. Run the schema:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
   Or import `database/schema.sql` via phpMyAdmin

### 2. Backend Setup (2 minutes)

```bash
cd backend
npm install
```

Create `backend/.env` file:
```env
PORT=4000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=food_distribution
JWT_SECRET=your_secret_key_here_change_this
```

Start backend:
```bash
npm start
# or for development:
npm run dev
```

Backend runs on: `http://localhost:4000`

### 3. Frontend Setup (2 minutes)

Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:1234` (or another port)

## Testing the System

### 1. Create Test Users

1. Go to `/signup`
2. Create users with different roles:
   - **Donor**: Add food items
   - **Receiver**: Claim food items
   - **Volunteer**: Accept deliveries
   - **Admin**: Run AI decisions

### 2. Test Flow

1. **Donor** adds a food item with expiry date
2. **Receiver** views available items and claims one
3. **Admin** clicks "Run AI Decision" to assign claims
4. **Volunteer** accepts delivery and marks it complete

### 3. Admin Features

- View all users, food items, claims
- Check audit logs
- Manually trigger AI decision for pending claims

## Troubleshooting

### Database Connection Error
- Check MySQL is running
- Verify `.env` file has correct credentials
- Ensure database `food_distribution` exists

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: Parcel will auto-assign another port

### CORS Errors
- Ensure backend is running on port 4000
- Check `API_URL` in frontend code matches backend URL

## Default Test Data

You can manually insert test data via MySQL:

```sql
-- Create a test admin user (password: admin123)
INSERT INTO users (name, email, phone, password, role) 
VALUES ('Admin', 'admin@test.com', '1234567890', '$2a$10$...', 'admin');
```

(Use bcrypt to hash passwords for test users)


