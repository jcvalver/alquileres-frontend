import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu after navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // When menu closes, restore focus to the mobile menu button (if present)
  useEffect(() => {
    if (!menuOpen) {
      const opener = document.getElementById("mobile-menu-button") as HTMLElement | null;
      opener?.focus();
    }
  }, [menuOpen]);

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Mobile drawer sidebar (controlled) */}
      <Sidebar mobile open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="flex-1 flex flex-col lg:ml-64">
        <Navbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 bg-gray-100 p-6 pb-20 sm:pb-6">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
