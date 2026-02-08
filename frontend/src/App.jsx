import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from './auth/AuthContext'
import AuthGuard from "./auth/AuthGuard"
import { TodayPage } from "./pages/Today/TodayPage"
import { LoginPage } from "./pages/LoginPage"
import { RegisterPage } from "./pages/RegistrationPage"
import { Navbar } from "./components/navbar"
import LibraryPage from "./pages/Library/LibraryPage"

//creating temp placeholders
//const LoginPage = () => <div>Login</div>
//const TodayPage = () => <div>Today</div>


function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Navigate to="/today" replace />} />

          {/* Protected Routes */}
          
          {/* 1. Dashboard Route */}
          <Route
            path="/today"
            element={
              <AuthGuard>
                <div className="flex flex-col min-h-screen">
                  <Navbar />
                  <TodayPage />
                </div>
              </AuthGuard>
            }
          />

          {/* 2. ✅ LIBRARY ROUTE (Using your LibraryPage.jsx) */}
          <Route
            path="/library"
            element={
              <AuthGuard>
                <div className="flex flex-col min-h-screen">
                  <Navbar />
                  {/* Here is where we use it! */}
                  <LibraryPage /> 
                </div>
              </AuthGuard>
            }
          />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;