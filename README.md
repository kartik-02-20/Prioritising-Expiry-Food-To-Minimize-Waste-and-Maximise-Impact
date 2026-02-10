# 🍽️ Food Distribution System - AI-Assisted Platform

A smart, database-driven web platform that connects Donors, Receivers, and Volunteers, where AI logic ensures that perishable food is utilized before expiry and distributed fairly.

## 🎯 Project Overview

This system minimizes food waste by prioritizing near-expiry food items and ensuring they reach the most deserving receivers first through intelligent AI-based decision-making.

## 🛠️ Technology Stack

- **Frontend**: React + TailwindCSS + Parcel
- **Backend**: Node.js + Express
- **Database**: MySQL
- **AI Integration**: Rule-based and weighted decision logic
- **Authentication**: JWT + bcrypt

## 📋 Features

### Role-Based Access Control
- **Donor**: Add food items with expiry details
- **Receiver**: View and claim available food items
- **Volunteer**: Accept and manage deliveries
- **Admin**: Manage users, food items, claims, and trigger AI decisions

### AI Components

1. **Food Prioritization AI**
   - Calculates priority score based on expiry time, category, and quantity
   - Formula: `priority_score = 0.6 * (1 / hoursUntilExpiry) + 0.3 * categoryWeight + 0.1 * qtyWeight`

2. **Receiver Matching AI**
   - Selects best receiver after claim window closes
   - Formula: `ai_score = 0.5 * vulnerability_score + 0.3 * proximity_factor + 0.2 * claim_time_factor`

### Dynamic Claim Windows
- ≤ 6 hrs to expiry: 1 hr claim window
- 6–12 hrs: 2 hr claim window
- 12–24 hrs: 4 hr claim window
- > 24 hrs: 6–12 hr claim window

## 📦 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MySQL (XAMPP recommended for localhost)
- npm or yarn

### Step 1: Database Setup

1. Start MySQL server (via XAMPP or your MySQL service)
2. Open MySQL command line or phpMyAdmin
3. Run the schema file:

```bash
mysql -u root -p < database/schema.sql
```

Or import `database/schema.sql` via phpMyAdmin.

### Step 2: Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file in `backend/` directory:
```env
PORT=4000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=food_distribution
JWT_SECRET=your_secret_key_here_change_this
```

4. Start the backend server:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

Backend will run on `http://localhost:4000`

### Step 3: Frontend Setup

1. Open a new terminal and navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

Frontend will run on `http://localhost:1234` (or another port if 1234 is busy)

## 🚀 Usage

### 1. Sign Up
- Navigate to `/signup`
- Fill in your details (name, email, phone, password)
- Select your role (Donor, Receiver, Volunteer, or Admin)
- Optional: Add location (lat/lng) and vulnerability score

### 2. Login
- Navigate to `/login`
- Enter your email and password
- You'll be redirected to your role-specific dashboard

### 3. Role-Specific Actions

#### Donor
- Add food items with title, description, quantity, category, and expiry date
- View all your added food items with their status and claim counts

#### Receiver
- Browse available food items sorted by AI priority
- Click "Claim" to submit a claim with:
  - Number of people
  - Delivery mode (pickup/delivery)
  - Optional reason

#### Volunteer
- View available deliveries (assigned but not yet picked up)
- Accept deliveries
- Mark deliveries as complete after delivery

#### Admin
- View all users, food items, claims, and audit logs
- Click "Run AI Decision" to manually trigger AI matching for pending claims
- Monitor system activity through audit logs

## 📊 Database Schema

### Tables
- **users**: User accounts with roles and vulnerability scores
- **food_items**: Food items with expiry dates and priority scores
- **claims**: Claims made by receivers
- **audit_log**: System activity logs

See `database/schema.sql` for complete schema.

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user

### Food Items
- `GET /api/items` - Get all available food items
- `POST /api/items` - Add new food item (Donor only)
- `GET /api/items/my-items` - Get donor's food items

### Claims
- `POST /api/claim` - Submit a claim (Receiver only)
- `GET /api/claim/my-claims` - Get receiver's claims

### AI Decision
- `POST /api/decision/run` - Run AI decision for pending claims (Admin only)

### Admin
- `GET /api/admin/users` - Get all users
- `GET /api/admin/food` - Get all food items
- `GET /api/admin/claims` - Get all claims
- `GET /api/admin/audit-log` - Get audit logs

### Volunteer
- `GET /api/volunteer/available` - Get available deliveries
- `GET /api/volunteer/deliveries` - Get volunteer's deliveries
- `POST /api/volunteer/accept/:claimId` - Accept delivery
- `POST /api/volunteer/complete/:claimId` - Mark delivery complete

## 🧠 AI Logic Explanation

### Food Prioritization
When a donor adds a food item, the system calculates a priority score:
- **Urgency Factor** (60%): Based on hours until expiry
- **Category Weight** (30%): Cooked > Packaged > Canned
- **Quantity Weight** (10%): Normalized quantity

### Receiver Matching
After the claim window closes, the system evaluates all claims:
- **Vulnerability Score** (50%): Receiver's vulnerability score
- **Proximity Factor** (30%): Location-based (if available)
- **Claim Time Factor** (20%): Earlier claims get slight preference

The receiver with the highest AI score wins the claim.

## 📝 Project Structure

```
1Food/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── items.js
│   │   ├── claims.js
│   │   ├── decision.js
│   │   ├── admin.js
│   │   └── volunteer.js
│   ├── utils/
│   │   └── aiLogic.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── DonorDashboard.jsx
│   │   │   ├── ReceiverDashboard.jsx
│   │   │   ├── VolunteerDashboard.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── App.jsx
│   │   └── index.jsx
│   ├── index.html
│   └── package.json
├── database/
│   └── schema.sql
└── README.md
```

## 🎓 Viva-Ready Explanation

**"Our system connects donors, receivers, and volunteers through a database-driven AI model that prioritizes perishable food and distributes it fairly. AI is used in two phases: (1) to rank food items by urgency, and (2) to select the best receiver after claims close. This ensures minimal food waste and efficient utilization."**

## 🔒 Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Role-based access control
- Protected API routes

## 🚧 Future Enhancements

- Real-time notifications
- Email/SMS alerts
- Mobile app integration
- Advanced distance calculation for proximity
- Machine learning for improved AI scores
- Image upload for food items
- Rating and feedback system

## 📄 License

This project is created for educational purposes.

## 👥 Contributors

Built as part of an academic project demonstrating AI-assisted food distribution systems.

---

**Note**: For production deployment, update environment variables, use secure JWT secrets, and configure proper database credentials.


"# Prioritising-Expiry-Food-To-Minimize-Waste-and-Maximise-Impact" 
