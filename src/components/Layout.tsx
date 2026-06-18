import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-cream">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <main className="flex-1 md:ml-0 pb-20 md:pb-0">
        <div className="p-6 md:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
