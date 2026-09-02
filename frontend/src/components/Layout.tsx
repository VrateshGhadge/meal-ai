import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function Layout() {
  return (
    <div className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/15 selection:text-primary">
      <Navbar />
      <main className="flex-1 flex flex-col w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <Outlet />
      </main>
    </div>
  );
}
