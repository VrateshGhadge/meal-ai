import React, { useState, useEffect } from 'react';
import { 
  Menu, Search, Plus, Settings, User, 
  ChevronRight, ArrowRight, X, Clock, Check, Sparkles
} from 'lucide-react';
import { 
  Recipe, MealEntry, TodaysMeals, signin, signup, isAuthenticated, fetchRecipes, fetchTodaysMeals, 
  addMealToToday, removeMealFromToday, generateRecipe 
} from './api/api';

type View = 'auth' | 'today' | 'recipes' | 'recipe-detail' | 'create-ai';

const EMPTY_TODAY: TodaysMeals = { breakfast: [], lunch: [], dinner: [] };

export default function App() {
  const [currentView, setCurrentView] = useState<View>(() => (isAuthenticated() ? 'today' : 'auth'));
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [todayMeals, setTodayMeals] = useState<TodaysMeals>(EMPTY_TODAY);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // App Navigation
  const navigate = (view: View, recipe?: Recipe) => {
    if (recipe) setSelectedRecipe(recipe);
    setCurrentView(view);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  };

  const handleLogin = async (email: string, password: string) => {
    await signin(email, password);
    setCurrentView('today');
  };

  const handleRegister = async (username: string, email: string, password: string) => {
    await signup(username, email, password);
    setCurrentView('today');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setCurrentView('auth');
  };

  // Load today's meal plan once authenticated
  useEffect(() => {
    if (currentView !== 'auth') {
      fetchTodaysMeals().then(setTodayMeals).catch(() => {});
    }
  }, [currentView]);

  const refreshToday = () => {
    fetchTodaysMeals().then(setTodayMeals).catch(() => {});
  };

  if (currentView === 'auth') {
    return <AuthView onLogin={handleLogin} onRegister={handleRegister} />;
  }

  return (
    <div className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/20 selection:text-primary">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-12">
            <button 
              onClick={() => navigate('today')}
              className="text-xl font-serif tracking-tight font-medium"
            >
              MealAI
            </button>
            <nav className="hidden sm:flex items-center gap-6 text-sm">
              <button 
                onClick={() => navigate('today')}
                className={`transition-colors ${currentView === 'today' ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Today
              </button>
              <button 
                onClick={() => navigate('recipes')}
                className={`transition-colors ${currentView === 'recipes' ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Recipes
              </button>
              <button 
                onClick={() => navigate('create-ai')}
                className={`transition-colors ${currentView === 'create-ai' ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Create
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 -mr-2 text-muted-foreground hover:text-foreground transition-colors sm:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="relative hidden sm:block">
              <button 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex size-8 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                title="Account"
                aria-label="Account menu"
              >
                <User size={16} />
              </button>
              {userMenuOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 z-50 w-48 bg-card border border-border rounded-sm shadow-subtle py-1.5">
                    <div className="px-4 py-2 text-xs text-muted-foreground border-b border-border/50 mb-1">
                      Signed in as
                    </div>
                    <button 
                      onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-secondary/60 transition-colors flex items-center gap-2"
                    >
                      Log out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {mobileMenuOpen && (
          <nav className="sm:hidden border-t border-border/50 bg-background/95 backdrop-blur-md px-6 py-3 space-y-1">
            <button 
              onClick={() => navigate('today')}
              className={`block w-full text-left px-3 py-2.5 rounded-sm text-sm transition-colors ${currentView === 'today' ? 'bg-secondary text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Today
            </button>
            <button 
              onClick={() => navigate('recipes')}
              className={`block w-full text-left px-3 py-2.5 rounded-sm text-sm transition-colors ${currentView === 'recipes' ? 'bg-secondary text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Recipes
            </button>
            <button 
              onClick={() => navigate('create-ai')}
              className={`block w-full text-left px-3 py-2.5 rounded-sm text-sm transition-colors ${currentView === 'create-ai' ? 'bg-secondary text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Create
            </button>
            <button 
              onClick={handleLogout}
              className="block w-full text-left px-3 py-2.5 rounded-sm text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Log out
            </button>
          </nav>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {currentView === 'today' && <TodayView meals={todayMeals} onNavigate={navigate} onRefresh={setTodayMeals} />}
        {currentView === 'recipes' && <RecipesView onNavigate={navigate} onLoad={setRecipes} />}
        {currentView === 'recipe-detail' && selectedRecipe && <RecipeDetailView recipe={selectedRecipe} onNavigate={navigate} onMealPlanChanged={refreshToday} />}
        {currentView === 'create-ai' && <CreateRecipeView onNavigate={navigate} onMealPlanChanged={refreshToday} />}
      </main>
    </div>
  );
}

// --- Views ---

function AuthView({ onLogin, onRegister }: { onLogin: (email: string, password: string) => Promise<void>, onRegister: (username: string, email: string, password: string) => Promise<void> }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password || (!isLogin && !username)) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await onLogin(email, password);
      } else {
        await onRegister(username, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 lg:px-24">
        <div className="max-w-sm w-full mx-auto space-y-10">
          <div>
            <h1 className="text-3xl font-serif mb-2">MealAI</h1>
            <p className="text-muted-foreground">
              {isLogin ? 'Welcome back. Sign in to your account.' : 'Create an account to start planning.'}
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="username">Username</label>
                  <input 
                    id="username" 
                    type="text" 
                    placeholder="chef_yash"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-2.5 bg-transparent border border-border rounded-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="email">Email</label>
                <input 
                  id="email" 
                  type="email" 
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-transparent border border-border rounded-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="password">Password</label>
                <input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-transparent border border-border rounded-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-2.5 bg-primary text-primary-foreground rounded-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : isLogin ? 'Sign In' : 'Create Account'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="text-center">
            <button 
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </div>
      <div className="hidden lg:block lg:flex-1 relative bg-secondary">
        <img 
          src="/assets/fdef8.png"
          alt="Gourmet food on a white plate"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    </div>
  );
}

function TodayView({ meals, onNavigate, onRefresh }: { meals: TodaysMeals, onNavigate: (v: View, r?: Recipe) => void, onRefresh: (m: TodaysMeals) => void }) {
  const allMeals = [...meals.breakfast, ...meals.lunch, ...meals.dinner];
  const calories = allMeals.reduce((sum, e) => sum + (e.recipe.calories || 0), 0);
  const protein = allMeals.reduce((sum, e) => sum + (e.recipe.protein || 0), 0);
  const carbs = allMeals.reduce((sum, e) => sum + (e.recipe.carbs || 0), 0);
  const fat = allMeals.reduce((sum, e) => sum + (e.recipe.fat || 0), 0);

  const handleRemove = async (mealEntryId: string) => {
    try {
      await removeMealFromToday(mealEntryId);
      const updated = await fetchTodaysMeals();
      onRefresh(updated);
    } catch {
      // keep the current state if removal fails
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-500">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif mb-2">Today</h1>
        </div>
        
        <div className="flex gap-6 sm:gap-8 text-sm flex-wrap">
          <div>
            <div className="text-muted-foreground mb-1">Calories</div>
            <div className="text-xl font-serif">{calories.toLocaleString()} <span className="text-sm text-muted-foreground font-sans">/ 2,000</span></div>
          </div>
          <div>
            <div className="text-muted-foreground mb-1">Protein</div>
            <div className="text-xl font-serif">{protein}g</div>
          </div>
          <div>
            <div className="text-muted-foreground mb-1">Carbs</div>
            <div className="text-xl font-serif">{carbs}g</div>
          </div>
          <div>
            <div className="text-muted-foreground mb-1">Fat</div>
            <div className="text-xl font-serif">{fat}g</div>
          </div>
        </div>
      </header>

      <div className="space-y-12">
        <MealSlot 
          title="Breakfast" 
          entries={meals.breakfast} 
          onNavigate={onNavigate} 
          onRemove={handleRemove}
        />
        <MealSlot 
          title="Lunch" 
          entries={meals.lunch} 
          onNavigate={onNavigate} 
          onRemove={handleRemove}
        />
        <MealSlot 
          title="Dinner" 
          entries={meals.dinner} 
          onNavigate={onNavigate} 
          onRemove={handleRemove}
        />
      </div>
    </div>
  );
}

function MealSlot({ title, entries, onNavigate, onRemove }: { title: string, entries: MealEntry[], onNavigate: (v: View, r?: Recipe) => void, onRemove: (mealEntryId: string) => void }) {
  return (
    <section>
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/50">
        <h2 className="text-lg font-serif">{title}</h2>
        {entries.length > 0 && (
          <span className="text-xs text-muted-foreground">{entries.length} {entries.length === 1 ? 'item' : 'items'}</span>
        )}
      </div>
      
      {entries.length === 0 ? (
        <button 
          onClick={() => onNavigate('recipes')}
          className="w-full flex items-center justify-center p-8 border border-dashed border-border rounded-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors group"
        >
          <div className="flex items-center gap-2">
            <Plus size={18} className="group-hover:scale-110 transition-transform" />
            <span>Add meal</span>
          </div>
        </button>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <div key={entry.id} className="flex flex-col sm:flex-row gap-5 group border border-border/50 rounded-sm p-4 hover:bg-secondary/30 transition-colors">
              <div 
                className="w-full sm:w-52 h-40 sm:h-32 bg-secondary rounded-sm overflow-hidden cursor-pointer shrink-0"
                onClick={() => onNavigate('recipe-detail', entry.recipe)}
              >
                <img 
                  src={entry.recipe.image} 
                  alt={entry.recipe.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              </div>
              <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                <div>
                  <div className="flex justify-between items-start gap-4">
                    <h3 
                      className="text-lg font-serif mb-1 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => onNavigate('recipe-detail', entry.recipe)}
                    >
                      {entry.recipe.title}
                    </h3>
                    <button 
                      onClick={() => onRemove(entry.id)}
                      className="text-muted-foreground hover:text-red-500 transition-colors p-1 -mr-1 shrink-0"
                      title="Remove meal"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1.5">
                    <span>{entry.recipe.calories} kcal</span>
                    <span className="w-1 h-1 rounded-full bg-border" />
                    <span>{entry.recipe.protein}g protein</span>
                    <span className="w-1 h-1 rounded-full bg-border" />
                    <span className="flex items-center gap-1"><Clock size={13} /> {entry.recipe.time}</span>
                  </div>
                </div>
                
                <div className="mt-3 flex gap-4">
                  <button 
                    onClick={() => onNavigate('recipe-detail', entry.recipe)}
                    className="text-sm font-medium hover:text-primary transition-colors flex items-center gap-1"
                  >
                    View recipe <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function RecipesView({ onNavigate, onLoad }: { onNavigate: (v: View, r?: Recipe) => void, onLoad: (recipes: Recipe[]) => void }) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchRecipes()
      .then((data) => {
        if (cancelled) return;
        setRecipes(data);
        onLoad(data);
      })
      .catch(() => {
        if (!cancelled) setRecipes([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [onLoad]);

  const filtered = search.trim()
    ? recipes.filter((r) => r.title.toLowerCase().includes(search.trim().toLowerCase()))
    : recipes;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-border/50">
        <div>
          <h1 className="text-4xl font-serif mb-2">Recipes</h1>
          <p className="text-muted-foreground">Discover meals for your daily plan.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-transparent border border-border rounded-sm focus:outline-none focus:border-primary transition-colors w-full sm:w-64"
            />
          </div>
          <button className="px-4 py-2 border border-border rounded-sm hover:bg-secondary/50 transition-colors flex items-center justify-center gap-2">
            <Settings size={16} /> Filters
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <span className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-24">
          <h3 className="text-xl font-serif mb-2">No recipes yet</h3>
          <p className="text-muted-foreground mb-6">Generate your first recipe with AI.</p>
          <button
            onClick={() => onNavigate('create-ai')}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Sparkles size={16} /> Create a recipe
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24">
          <h3 className="text-xl font-serif mb-2">No results for "{search}"</h3>
          <p className="text-muted-foreground">Try a different search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filtered.map(recipe => (
            <div key={recipe.id} className="group cursor-pointer" onClick={() => onNavigate('recipe-detail', recipe)}>
              <div className="aspect-[4/3] bg-secondary rounded-sm overflow-hidden mb-4">
                <img 
                  src={recipe.image} 
                  alt={recipe.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              </div>
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                {recipe.type}
              </div>
              <h3 className="text-xl font-serif mb-2 group-hover:text-primary transition-colors">
                {recipe.title}
              </h3>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span>{recipe.calories} kcal</span>
                <span className="w-1 h-1 rounded-full bg-border" />
                <span>{recipe.time}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RecipeDetailView({ recipe, onNavigate, onMealPlanChanged }: { recipe: Recipe, onNavigate: (v: View) => void, onMealPlanChanged: () => void }) {
  const [pickingMealType, setPickingMealType] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addedType, setAddedType] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleAddToToday = async (mealType: string) => {
    if (adding) return;
    setAdding(true);
    setError('');
    try {
      await addMealToToday(recipe.id, mealType);
      setAddedType(mealType);
      onMealPlanChanged();
      setTimeout(() => {
        setPickingMealType(false);
        setAddedType(null);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add meal');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-500 pb-12">
      <button 
        onClick={() => onNavigate('recipes')}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        <ChevronRight size={16} className="rotate-180" /> Back to recipes
      </button>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-24">
        {/* Left Column: Imagery */}
        <div className="w-full lg:w-1/2">
          <div className="aspect-[4/5] bg-secondary rounded-sm overflow-hidden sticky top-24">
            <img 
              src={recipe.image} 
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right Column: Info */}
        <div className="w-full lg:w-1/2 py-4">
          <div className="mb-8">
            <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
              {recipe.type}
            </div>
            <h1 className="text-4xl sm:text-5xl font-serif leading-tight mb-6">
              {recipe.title}
            </h1>
            
            <div className="flex flex-col gap-3 mb-8">
              {!pickingMealType ? (
                <button 
                  onClick={() => setPickingMealType(true)}
                  disabled={adding}
                  className="self-start px-6 py-3 bg-primary text-primary-foreground rounded-sm font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-60"
                >
                  <Plus size={18} /> Add to today
                </button>
              ) : (
                <div className="flex flex-wrap gap-2 items-center">
                  {(['breakfast', 'lunch', 'dinner'] as const).map((mealType) => (
                    <button
                      key={mealType}
                      onClick={() => handleAddToToday(mealType)}
                      disabled={adding}
                      className={`px-5 py-2.5 rounded-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-60 ${
                        addedType === mealType
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border hover:bg-secondary'
                      }`}
                    >
                      {adding && addedType === mealType ? (
                        <><span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" /> Adding...</>
                      ) : addedType === mealType ? (
                        <><Check size={16} /> Added to {mealType}</>
                      ) : (
                        <>{mealType.charAt(0).toUpperCase() + mealType.slice(1)}</>
                      )}
                    </button>
                  ))}
                  <button
                    onClick={() => { setPickingMealType(false); setError(''); }}
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                    title="Cancel"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {error && (
                <div className="text-sm text-red-600">{error}</div>
              )}
            </div>
            
            <div className="grid grid-cols-4 gap-4 py-6 border-y border-border/50">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Calories</div>
                <div className="font-medium">{recipe.calories}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Protein</div>
                <div className="font-medium">{recipe.protein}g</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Carbs</div>
                <div className="font-medium">{recipe.carbs}g</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Fat</div>
                <div className="font-medium">{recipe.fat}g</div>
              </div>
            </div>
          </div>

          <div className="space-y-12">
            <section>
              <h2 className="text-2xl font-serif mb-6">Ingredients</h2>
              <ul className="space-y-4">
                {recipe.ingredients.map((ing, i) => (
                  <li key={i} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-2 shrink-0" />
                    <span className="leading-relaxed">{ing}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-serif mb-6">Instructions</h2>
              <div className="space-y-6">
                {recipe.instructions.map((step, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="font-serif text-muted-foreground text-lg w-6 shrink-0">{i + 1}.</div>
                    <div className="leading-relaxed text-foreground/90">{step}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateRecipeView({ onNavigate, onMealPlanChanged }: { onNavigate: (v: View, r?: Recipe) => void, onMealPlanChanged: () => void }) {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setError('');
    try {
      const recipe = await generateRecipe(prompt.trim());
      onMealPlanChanged();
      onNavigate('recipe-detail', recipe);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recipe');
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full pt-12 animate-in fade-in duration-500">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-serif mb-4">What would you like to cook?</h1>
        <p className="text-lg text-muted-foreground">Describe what you have, or what you're craving.</p>
      </div>

      <div className="bg-card border border-border rounded-sm shadow-subtle p-6">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="I have chicken, rice, broccoli and eggs..."
          className="w-full h-32 bg-transparent text-lg resize-none focus:outline-none placeholder:text-muted-foreground/60 mb-6"
          disabled={isGenerating}
        />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border/50 pt-4">
          <div className="flex gap-2 flex-wrap">
            <button className="px-3 py-1.5 text-sm border border-border rounded-full hover:bg-secondary transition-colors text-muted-foreground">
              Dinner
            </button>
            <button className="px-3 py-1.5 text-sm border border-border rounded-full hover:bg-secondary transition-colors text-muted-foreground">
              High Protein
            </button>
          </div>
          <button 
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            {isGenerating ? (
              <>
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Creating...
              </>
            ) : (
              'Generate recipe'
            )}
          </button>
        </div>
      </div>
      
      {error && (
        <div className="mt-4 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm">
          {error}
        </div>
      )}

      {!isGenerating && !error && (
        <div className="mt-12 text-center text-sm text-muted-foreground">
          Your personal cooking assistant. No magic, just good food.
        </div>
      )}
    </div>
  );
}
