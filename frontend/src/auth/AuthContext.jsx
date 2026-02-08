import { createContext, useContext, useState, useEffect } from "react";
import apiClient from "../api/client"; // Import your configured axios client

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedToken = localStorage.getItem("token");
        if (storedToken) setToken(storedToken);
        setLoading(false);
    }, []);

   const login = async (email, password) => {
        try {
            // Change /login to /signin to match your userRoutes.js
            const response = await apiClient.post("/auth/signin", { email, password });
            const realToken = response.data.data.token;
            
            if (realToken) {
            localStorage.setItem("token", realToken);
            setToken(realToken);
            // This will trigger your navigate("/today")
        }
        } catch (error) {
            throw error;
        }
    };

// const login = async (emailOrUsername, password) => {
//     try {
//         const response = await apiClient.post("/auth/signin", { 
//             identifier: emailOrUsername, // Send it as 'identifier'
//             password 
//         });
        
//         const realToken = response.data.token;
//         if (realToken) {
//             localStorage.setItem("token", realToken);
//             setToken(realToken);
//         }
//     } catch (error) {
//         throw error;
//     }
// };


    // const register = async (username, email, password) => {
    //     try {
    //         // Change /register to /signup to match your userRoutes.js
    //         const response = await apiClient.post("/auth/signup", { username, email, password });
    //         const realToken = response.data.token;
            
    //         localStorage.setItem("token", realToken);
    //         setToken(realToken);
    //     } catch (error) {
    //         throw error;
    //     }
    // };

    const register = async (username, email, password) => {
    try {
        const response = await apiClient.post("/auth/signup", { username, email, password });
        
        // Grab the token directly from the successful signup response
        const realToken = response.data.data.token;
        
        if (realToken) {
            localStorage.setItem("token", realToken);
            setToken(realToken);
            // This will trigger the useEffect in TodayPage with a REAL token!
        }
    } catch (error) {
        throw error;
    }
};

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
    };

    const value = {
        token,
        isAuthenticated: !!token,
        login,
        register,
        logout,
        loading,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be inside AuthProvider");
    return context;
};