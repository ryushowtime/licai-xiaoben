import React from 'react';
import { Outlet, NavLink } from 'react-router';
import { LayoutDashboard, Wallet, TrendingUp, Settings } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { to: '/', icon: LayoutDashboard, label: '首页' },
  { to: '/manage', icon: Wallet, label: '基金管理' },
  { to: '/target', icon: TrendingUp, label: '目标计算' },
];

export const Layout = () => {
  return (
    <div className="flex h-screen w-full bg-bg-100 text-text-100 font-sans">
      <aside className="w-64 bg-bg-200 border-r border-primary-300 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-primary-300">
          <div className="flex items-center gap-2 text-primary-100">
            <TrendingUp size={24} className="stroke-[2.5]" />
            <h1 className="text-xl font-bold tracking-tight">理财小本本</h1>
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors font-medium',
                  isActive
                    ? 'bg-bg-300 text-primary-100'
                    : 'text-text-200 hover:bg-bg-100 hover:text-primary-100'
                )
              }
            >
              <item.icon size={20} className="flex-shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};
