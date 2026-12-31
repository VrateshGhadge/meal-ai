import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function Layout() {
  return (
    <div className="min-h-screen overflow-x-clip pt-3">
      <Navbar />
      <main className="mx-auto max-w-[1360px] px-[clamp(12px,2.5vw,32px)] pt-[18px] pb-[90px]">
        <Outlet />
      </main>
    </div>
  );
}
