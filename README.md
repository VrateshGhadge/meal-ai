# MealAI

A meal planning app that generates recipes on demand and helps you organize your daily meals.

**Live site:** https://meal-ai-frontend-eavd.onrender.com





https://github.com/user-attachments/assets/45fcc357-a647-47f7-9d69-6a4b06efeed7






## Features

- Generate recipes from a list of ingredients, dietary restrictions, or a general craving
- Recipes come with a title, ingredients, instructions, and estimated nutrition (calories, protein, carbs, fat)
- Recipe generation respects constraints in the prompt (e.g. "under 500 calories")
- Daily dashboard for organizing meals by breakfast, lunch, and dinner, with the day's total calories, protein, carbs, and fat
- Undo when you remove a meal
- Recipe library with search by dish or ingredient, and filtering by meal type
- JWT-based auth with protected routes
- AI-generated recipes are flagged separately. You can make your own public or private, or delete them

## Tech Stack

**Frontend**
- React 19
- React Router
- Tailwind CSS v4
- Motion for animations
- Vite + TypeScript

**Backend**
- Node.js / Express 5
- MongoDB with Mongoose
- JWT for auth, bcrypt for password hashing

**AI**
- OpenRouter chat models for recipe generation (defaults to a free model)
- Optional Google Imagen for image generation

## Getting Started

### Prerequisites

- Node.js 22 (pinned via mise, see `frontend/.mise.toml`; the frontend uses pnpm)
- MongoDB (local instance or Atlas)
- An OpenRouter API key

### Setup

Clone the repo:

```bash
git clone https://github.com/VrateshGhadge/meal-ai.git
cd meal-ai
```

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
pnpm install
```

Create `backend/.env`:

```env
PORT=3000
MONGO_URL=mongodb+srv://...
JWT_SECRET=something-long-and-random
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=google/gemma-4-26b-a4b-it:free
APP_URL=http://localhost:3000
AI_DAILY_LIMIT=10   # optional: AI recipes per user per day
UNSPLASH_ACCESS_KEY=...   # free key from unsplash.com/developers, needed for recipe photos in production
```

Create `frontend/.env` pointing at the backend:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

Run the backend:

```bash
cd backend
npm start
```

Run the frontend (in a separate terminal):

```bash
cd frontend
pnpm dev
```

The app will be available at `http://localhost:8443`.

### Tests

```bash
cd backend
npm test
```

The tests use a temporary in-memory database and fake AI replies, so they never touch your real data or your OpenRouter quota. The first run downloads MongoDB, which takes a little longer.

## Project Structure

```
meal-ai/
├── backend/
│   ├── test/                # Automated tests
│   └── src/
│       ├── config/          # DB connection
│       ├── controllers/     # Route logic (auth, recipes, meal plans, AI)
│       ├── middleware/      # Auth, validation, rate limits, error handling
│       ├── models/          # Mongoose schemas
│       ├── routes/          # Express routes
│       ├── scripts/         # Seed / cleanup / repair scripts
│       ├── services/        # AI generation, recipe photos, meal plan updates
│       ├── utils/           # Shared helpers
│       └── validation/      # Request validators
│
└── frontend/
    └── src/
        ├── api/              # API client
        ├── auth/             # Auth context and route guards
        ├── components/       # Shared UI components
        │   └── landing/      # Landing page sections
        ├── fonts/            # Instrument Sans, served from our own site
        ├── hooks/
        ├── lib/              # Types and formatting helpers
        ├── pages/            # Landing, Auth, Today, Library, RecipeDetail, Create
        └── stageshow/        # Parts for the animated demos on the landing page
```

## API Endpoints

**Auth**
- `POST /api/auth/signup`
- `POST /api/auth/signin`

**Recipes**
- `GET /api/recipes`
- `GET /api/recipes/:recipeId`
- `DELETE /api/recipes/:recipeId`

**Meal Plans**
- `GET /api/meal-plans/today?date=YYYY-MM-DD`
- `POST /api/meal-plans/create-plan`
- `POST /api/meal-plans/:mealPlanId/update`
- `DELETE /api/meal-plans/:planId/meals/:mealId`

**AI**
- `POST /api/ai/generate-recipe`
- `PATCH /api/ai/recipes/:recipeId/visibility`

## Notes

Recipe images are pulled from Unsplash. Nutrition values from the AI are estimates, not lab-verified figures — treat them as a rough guide rather than exact data.
