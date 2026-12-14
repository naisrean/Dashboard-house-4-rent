import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Building2,
  LayoutGrid,
  Users,
  Home,
  FileText,
  Tag,
  MapPin,
  BarChart2,
  Bell,
  Settings,
  LogOut,
} from 'lucide-react';

function Sidebar() {
  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutGrid },
    { name: 'Users', path: '/user', icon: Users },
    { name: 'Houses', path: '/house', icon: Home },
    { name: 'House Posts', path: '/housepost', icon: FileText},
    { name: 'Categories', path: '/category', icon: Tag },
    { name: 'Locations', path: '/location', icon: MapPin },
    { name: 'Notifications', path: '/notification', icon: Bell },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="flex flex-col justify-between w-64 h-screen bg-white border-r border-slate-200 select-none">
      {/* Top Section: Brand + Navigation */}
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-100">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600 text-white shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="text-lg font-semibold text-slate-800 tracking-tight">
            Admin Management
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`w-[18px] h-[18px] ${
                          isActive ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>

                    {/* Optional Notification Badge */}
                    {item.badge && (
                      <span className="px-2 py-0.5 text-xs font-semibold text-amber-700 bg-amber-100 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Logout */}
      <div className="p-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => console.log('Logout clicked')}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px] text-red-500" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;