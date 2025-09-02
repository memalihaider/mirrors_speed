"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Calendar, Home, Video, Menu, X, BookOpen, CreditCard } from "lucide-react";
import { useState } from "react";

const TeacherSidebar = () => {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const sidebarItems = [
    {
      icon: Home,
      label: "Dashboard",
      href: "/teacher",
    },
    {
      icon: BookOpen,
      label: "My Courses",
      href: "/teacher/courses",
    },
    
    {
      icon: Users,
      label: "All Students",
      href: "/teacher/students",
    },
    {
      icon: CreditCard,
      label: "Payments",
      href: "/teacher/payments",
    },
    {
      icon: Calendar,
      label: "Attendance",
      href: "/teacher/attendance",
    },
    {
      icon: Video,
      label: "Meetings",
      href: "https://zoom-mansolehubtraining.vercel.app",
    },
  ];

  const isActiveRoute = (href: string) => {
    // For external links, never mark as active
    if (href.startsWith('http')) return false;

    // For exact dashboard route, only match exactly
    if (href === '/teacher') {
      return pathname === '/teacher';
    }

    // For other routes, use startsWith logic
    return pathname?.startsWith(href);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={toggleMobileMenu}
        className="md:hidden fixed top-6 left-4 z-[60] p-2 rounded-lg bg-white shadow-lg border border-slate-200 hover:bg-slate-50 transition-colors"
      >
        {isMobileMenuOpen ? (
          <X className="w-5 h-5 text-slate-600" />
        ) : (
          <Menu className="w-5 h-5 text-slate-600" />
        )}
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed md:relative inset-y-0 left-0 z-40 w-64 md:w-auto
        transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:translate-x-0 transition-transform duration-300 ease-in-out
        h-full border-r flex flex-col overflow-y-auto bg-gradient-to-b from-slate-50 to-white shadow-lg
      `}>
        {/* Header Section */}
        <div className="p-6 border-b border-slate-200/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Home className="w-5 h-5 text-white" />
            </div>
            <div className="hidden md:block">
              <h2 className="text-xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                Teacher Portal
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Manage your classes</p>
            </div>
            <div className="md:hidden">
              <h2 className="text-lg font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                Teacher Portal
              </h2>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex flex-col w-full py-4 px-3 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActiveRoute(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMobileMenu}
                className={`group relative flex items-center gap-x-3 text-sm font-medium px-3 py-3 rounded-xl transition-all duration-200 ease-in-out ${isActive
                    ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25"
                    : "text-slate-600 hover:text-slate-800 hover:bg-slate-100/80"
                  }`}
              >
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r-full" />
                )}

                {/* Icon with background */}
                <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 ${isActive
                    ? "bg-white/20"
                    : "bg-slate-200/50 group-hover:bg-slate-300/60"
                  }`}>
                  <Icon
                    size={18}
                    className={`transition-all duration-200 ${isActive ? "text-white" : "text-slate-600 group-hover:text-slate-800"
                      }`}
                  />
                </div>

                {/* Label */}
                <span className="font-medium">{item.label}</span>

                {/* Hover effect */}
                {!isActive && (
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-500/0 to-purple-600/0 group-hover:from-blue-500/5 group-hover:to-purple-600/5 transition-all duration-200" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-auto p-4 border-t border-slate-200/60">
          <div className="text-xs text-slate-400 text-center">
            <p>Academy LMS v1.0</p>
          </div>
        </div>
      </div>
    </>
  );
};

export default TeacherSidebar;