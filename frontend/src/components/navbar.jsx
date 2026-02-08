import { useAuth } from "../auth/AuthContext";
import { Link } from "react-router-dom";

export const Navbar = () => {
    const { logout } = useAuth(); //

    return (
        <nav className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/70 backdrop-blur-xl">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                
                {/* Logo Section */}
                <Link to="/today" className="group flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 transition-transform group-hover:scale-110">
                        <span className="text-xl font-black text-white">M</span>
                    </div>
                    <span className="text-xl font-black tracking-tighter text-slate-900">
                        MEAL<span className="text-blue-600">AI</span>
                    </span>
                </Link>

                {/* Navigation Links */}
                <div className="flex items-center gap-8">
                    <Link to="/today" className="text-sm font-bold text-slate-500 transition-colors hover:text-slate-900">
                        Dashboard
                    </Link>
                    <Link to="/library" className="text-sm font-bold text-slate-400 transition-colors hover:text-slate-900">
                        Library
                    </Link>
                    
                    {/* Logout Button */}
                    <button 
                        onClick={logout}
                        className="rounded-xl bg-red-50 px-5 py-2 text-sm font-bold text-red-600 transition-all hover:bg-red-100 active:scale-95"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </nav>
    );
};