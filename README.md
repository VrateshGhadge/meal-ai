# 🍽️ MealAI - AI-Powered Meal Planning App

A modern, full-stack meal planning application powered by AI. Generate custom recipes, manage your daily meal plans, and track nutrition goals with ease.

![MealAI Demo](https://img.shields.io/badge/status-active-success.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## ✨ Features

### 🪄 AI Recipe Generation
- Generate custom recipes based on ingredients, dietary restrictions, or cravings
- Powered by Google's Gemini AI (gemma-3-27b-it)
- Smart nutrition calculation based on your requirements
- Automatic recipe categorization (breakfast, lunch, dinner)

### 📅 Daily Meal Planning
- Interactive dashboard for managing daily meals
- Drag-and-drop meal organization
- Track completed meals
- Visual meal cards with nutrition info

### 📚 Recipe Library
- Curated collection of healthy recipes
- Filter by meal type
- AI-generated recipe management
- Beautiful recipe cards with high-quality images

### 🎯 Key Capabilities
- Real-time nutrition tracking (calories, protein, carbs, fat)
- Responsive design (mobile & desktop)
- User authentication with JWT
- Beautiful, modern UI with smooth animations

---

## 🛠️ Tech Stack

### Frontend
- **React** - UI library
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **Axios** - HTTP client

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Google Gemini AI** - Recipe generation

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Google Gemini API key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/YOUR_USERNAME/mealai.git
cd mealai
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Install frontend dependencies**
```bash
cd ../frontend
npm install
```

4. **Set up environment variables**

Create `.env` file in the `backend` folder:
```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
GEMINI_API_KEY=your_gemini_api_key
```

5. **Start the backend server**
```bash
cd backend
npm start
```

6. **Start the frontend development server**
```bash
cd frontend
npm run dev
```

7. **Open your browser**
Navigate to `http://localhost:5173`

---

## 📁 Project Structure

```
mealai/
├── src
│   ├── config
│   │   └── db.js
│   ├── controllers
│   │   ├── aiController.js
│   │   ├── authController.js
│   │   ├── mealPlanController.js
│   │   └── recipeController.js
│   ├── middleware
│   │   └── authMiddleware.js
│   ├── models
│   │   ├── mealPlan.js
│   │   ├── recipe.js
│   │   └── user.js
│   ├── routes
│   │   ├── aiRoutes.js
│   │   ├── mealPlanRoutes.js
│   │   ├── recipeRoutes.js
│   │   └── userRoutes.js
│   ├── scripts
│   │   ├── clean.js
│   │   ├── seedAI.js
│   │   └── seedRecipes.js
│   ├── utils
│   │   └── ingredientMatcher.js
│   ├── validation
│   │   └── authValidator.js
│   └── index.js
│   ├── package.json
│   └── .env
│
├── frontend/
├── src
│   ├── api
│   │   ├── client.js
│   │   └── mealsApi.js
│   ├── auth
│   │   ├── AuthContext.jsx
│   │   └── AuthGuard.jsx
│   ├── components
│   │   ├── ConfirmModal.jsx
│   │   ├── EmptyState.jsx
│   │   ├── Loader.jsx
│   │   ├── MagicGenerateModal.jsx
│   │   ├── MealDetailModal.jsx
│   │   ├── Toast.jsx
│   │   └── navbar.jsx
│   ├── pages
│   │   ├── Library
│   │   │   └── LibraryPage.jsx
│   │   ├── Today
│   │   │   ├── MealCard.jsx
│   │   │   ├── MealSection.jsx
│   │   │   └── TodayPage.jsx
│   │   ├── dashboard
│   │   │   ├── DailyMealCard.jsx
│   │   │   └── MealCard.jsx
│   │   ├── LoginPage.jsx
│   │   └── RegistrationPage.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
│   └── .env
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## 🎨 Key Features Explained

### AI Recipe Generation
The app uses Google's Gemini AI to generate custom recipes. Users can:
- Describe ingredients they have
- Specify dietary goals (high protein, low calorie, etc.)
- Set nutrition targets
- Choose meal type

The AI then creates a complete recipe with:
- Title
- Ingredient list with measurements
- Step-by-step instructions
- Accurate nutrition information
- Auto-selected recipe image

### Smart Nutrition Calculation
- Extracts nutrition targets from user prompts
- Calculates calories and macros based on ingredients
- Respects user-specified limits (e.g., "under 500 calories")
- Provides realistic nutrition estimates

### Recipe Management
- AI-generated recipes are marked with a special badge
- Users can delete their AI-generated recipes
- Recipes in active meal plans are protected from deletion
- Beautiful recipe cards with hover effects

---

## 🔐 Authentication

The app uses JWT-based authentication:
- Secure user registration and login
- Password hashing with bcrypt
- Protected routes with middleware
- Token stored in localStorage

---

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Recipes
- `GET /api/recipes` - Get all public recipes
- `DELETE /api/recipes/:id` - Delete AI-generated recipe

### Meal Plans
- `GET /api/meal-plans/today` - Get today's meal plan
- `POST /api/meal-plans/create-plan` - Create new meal plan
- `POST /api/meal-plans/:id/update` - Update meal
- `DELETE /api/meal-plans/:planId/meals/:mealId` - Delete meal

### AI
- `POST /api/ai/generate-recipe` - Generate recipe with AI

---

## 🎯 Future Enhancements

- [ ] Grocery list generation
- [ ] Meal prep suggestions
- [ ] Calendar view for weekly planning
- [ ] Recipe sharing with friends
- [ ] Nutrition goal tracking
- [ ] Favorite recipes
- [ ] Recipe ratings and reviews
- [ ] Export meal plans to PDF


---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📧 Contact

For questions or feedback, please open an issue on GitHub.

---

## 🙏 Acknowledgments

- Google Gemini AI for recipe generation
- Unsplash for recipe images
- Tailwind CSS for styling utilities

---

**Built with ❤️ using React, Node.js, and AI**