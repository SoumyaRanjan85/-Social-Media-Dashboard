# Social Media Analytics Dashboard

A complete, production-ready, full-stack **Social Media Analytics Dashboard** designed to link social channels, manage drafts, queue scheduled posts, visualize follower growth, analyze engagement rates, and manage administrative settings. 

## Feature Checklist
- 🔐 **Authentication**: JWT log in, registration, forgot/reset password, email confirmations, Google OAuth simulation.
- 🔗 **Social Connector**: Linked profiles for Twitter/X, Instagram, Facebook, and LinkedIn with OAuth simulation and growth seeding.
- ✍️ **Post Composer**: Real-time mockup previews for Twitter, Instagram, and Facebook, local multi-image/video uploads, dynamic character validators, and scheduler.
- 📅 **Visual Calendar**: Day grid representing drafts, published, queued, and failed post states, with drag-and-drop actions.
- 📊 **Rich Analytics**: Followers curves, stacked interactions bar charts, heatmaps for peak traffic posting times, and comparisons.
- 📥 **Reporting Tools**: Single-click PDF strategy report formatting and spreadsheet CSV exports.
- 🛠 **Admin Control**: User profile status management (suspend/activate), system audit logging, and global queues checks.
- 🎨 **Premium UI**: Seamless light/dark mode transitions, responsive hamburger layout, and canvas-confetti celebrate animations.

---

## Technical Stack
* **Frontend**: React (Vite), Tailwind CSS, Redux Toolkit, React Router, Recharts, Lucide Icons, Canvas-Confetti.
* **Backend**: Node.js, Express, Prisma ORM, JSON Web Token (JWT), Multer, Node-Cron.
* **Database**: PostgreSQL (Prisma).
* **Analytics & Exports**: PDFKit, CSV-Writer.

---

## Folder Architecture

```
Social Media Dashboard/
├── client/                     # React Frontend
│   ├── src/
│   │   ├── components/         # Reusable layouts and custom skeletons
│   │   ├── pages/              # Auth page cards and dashboard panels
│   │   ├── layouts/            # Auth and Sidebar workspace wrappers
│   │   ├── redux/              # Redux slices (auth, posts, analytics, channels)
│   │   ├── main.jsx            # Entry mount script
│   │   └── index.css           # Global Tailwind directives & variables
│   ├── tailwind.config.js      # Styling selectors configurations
│   └── vite.config.js          # Hot-reload and proxies routing
├── server/                     # Node/Express Backend
│   ├── config/                 # DB sharing clients
│   ├── prisma/                 # PostgreSQL migrations and seed scripts
│   ├── controllers/            # Logic controllers (Auth, Posts, Analytics, Admin)
│   ├── routes/                 # Routing namespaces
│   ├── middlewares/            # JWT validation, upload filter, rate limiting
│   ├── services/               # Cron publishing and social API mock clients
│   ├── utils/                  # PDFKit templates & CSV writers
│   ├── validators/             # Request parameters validators
│   └── server.js               # Main bootstrap script
└── README.md                   # Setup Documentation
```

---

## Entity-Relationship Schema

Below is the database mapping generated using Mermaid:

```mermaid
erDiagram
    User ||--o| Profile : "has profile"
    User ||--o{ SocialAccount : "links channels"
    User ||--o{ Post : "composes updates"
    User ||--o{ Notification : "receives warnings"
    User ||--o{ Report : "compiles summaries"
    User ||--o{ ActivityLog : "triggers logs"
    
    SocialAccount ||--o{ Followers : "logs growth"
    Post ||--o| ScheduledPost : "has queue"
    Post ||--o{ Analytics : "tracks engagement"

    User {
        string id PK
        string email UK
        string password
        string role "USER | ADMIN"
        boolean isVerified
        string verificationToken
        string status "ACTIVE | SUSPENDED"
        datetime createdAt
    }

    Profile {
        string id PK
        string userId FK
        string bio
        string avatar
        string phone
        string company
        string timezone
        string theme "dark | light"
        json notificationSettings
    }

    SocialAccount {
        string id PK
        string userId FK
        string platform "TWITTER | INSTAGRAM | FACEBOOK | LINKEDIN"
        string username
        string accountName
        string avatar
        string accessToken
        string refreshToken
        datetime expiresAt
        boolean isConnected
    }

    Post {
        string id PK
        string userId FK
        string content
        json mediaUrls
        json platforms
        string status "DRAFT | SCHEDULED | PUBLISHED | FAILED"
        datetime createdAt
    }

    ScheduledPost {
        string id PK
        string postId FK
        datetime scheduledAt
        boolean isPublished
        int failedAttempts
        string errorMessage
    }

    Analytics {
        string id PK
        string postId FK
        int impressions
        int reach
        int engagement
        int likes
        int comments
        int shares
        datetime date
    }

    Followers {
        string id PK
        string socialAccountId FK
        int count
        datetime date
    }
```

---

## Installation & Setup

### Requirements
* Node.js v16+
* PostgreSQL instance running (Supabase / Neon DB)

### Step 1: Database Setup
1. Open `server/.env` and replace `DATABASE_URL` with your active PostgreSQL string.
2. Initialize schema structure and generate dependencies inside `server/`:
   ```bash
   cd server
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

### Step 2: Start Backend Server
```bash
cd server
npm run start
```
The server will bind on `http://localhost:5000` and start the cron scheduler checking for posts every minute.

### Step 3: Run Frontend Client
Open a separate terminal window:
```bash
cd client
npm run dev
```
Open `http://localhost:5173` in your browser.

### Credentials for Seeding Access
You can log in instantly with the seeded profiles:
* **Admin Role**:
  * Email: `admin@socialanalytics.com`
  * Password: `password123`
* **Manager Role**:
  * Email: `user@socialanalytics.com`
  * Password: `password123`

---

## API Documentation

### Authentication `/api/auth`
* `POST /register`: Registers credentials, sends simulation verification email.
* `POST /login`: Logs in user, returns signed JWT.
* `GET /verify-email?token=...`: Confirms email token.
* `POST /forgot-password`: Requests password reset.
* `POST /reset-password`: Commits new password with token validation.
* `POST /google`: Simulates Google OAuth.
* `GET /me`: Returns details of current user.
* `PUT /profile`: Updates company details and timezone.
* `POST /avatar`: Uploads and saves profile picture.
* `PUT /password`: Changes account password.

### Social Accounts `/api/accounts`
* `GET /`: Lists all linked social profiles.
* `POST /connect`: Simulates connection and seeds follower history.
* `POST /reconnect/:id`: renews expired tokens.
* `DELETE /:id`: Disconnects channel.

### Posts Manager `/api/posts`
* `GET /`: Retrieves posts (supports `search`, `platform`, `status` filtering and pagination).
* `GET /calendar`: Fetches scheduled and published posts bounded by start/end timestamps.
* `GET /queue`: Returns current waiting scheduled post queues.
* `POST /upload`: Handles Multer single/multi-file uploads.
* `POST /`: Composes updates.
* `PUT /:id`: Modifies drafts/scheduled updates.
* `POST /:id/duplicate`: Clones existing update as draft.
* `DELETE /:id`: Deletes post.

### Analytics `/api/analytics`
* `GET /overview`: Gathers total engagement count, growth curves, top post lists.
* `GET /charts`: Returns daily follower growth timelines, engagement bars, and heatmaps.
* `GET /export/pdf`: Renders marketing PDF strategy overview.
* `GET /export/csv`: Compiles tabular data spreadsheet CSV.

### Admin Dashboard `/api/admin`
* `GET /users`: Lists registers (ADMIN only).
* `PUT /users/:id/status`: Suspends/activates profile status.
* `GET /logs`: Pulls global audit tracking.
* `GET /scheduled-posts`: Monitors global publishing queues.

---

## Third-Party Developer API Integrations

### Twitter / X Setup
1. Go to the [Twitter Developer Portal](https://developer.twitter.com/en/portal/dashboard).
2. Create a project and select **User authentication settings**.
3. Enable **OAuth 2.0** and set App Type to **Web App**.
4. Configure Redirect URI to `http://localhost:5000/api/accounts/callback/twitter`.
5. Capture Client ID and Secret to replace keys inside your server config.

### Facebook & Instagram Graph Setup
1. Access the [Facebook Developers Console](https://developers.facebook.com/).
2. Create a **Business App** and add **Facebook Login** product.
3. Configure Redirect URL to `http://localhost:5000/api/accounts/callback/facebook`.
4. Add **Instagram Graph API** scope permission check inside Login Settings.
5. Link your Instagram Professional account to a Facebook Page to pull metrics correctly.

### LinkedIn Setup
1. Sign in to the [LinkedIn Developer Portal](https://developer.linkedin.com/).
2. Create an App, link your company page, and request **Share on LinkedIn** and **Sign In with LinkedIn** scopes.
3. Define Callback Redirect URI to `http://localhost:5000/api/accounts/callback/linkedin`.
