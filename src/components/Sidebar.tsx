import { Home, Grid3x3, FileText, Users, Settings, X, Menu } from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  userRole: 'admin' | 'tenant';
  userName?: string;
}

export default function Sidebar({ activeTab, onTabChange, userRole, userName }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const adminMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'monitoring', label: 'Room Monitoring', icon: Grid3x3 },
    { id: 'billing', label: 'Billing Reports', icon: FileText },
    { id: 'tenants', label: 'Tenant Management', icon: Users },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  const tenantMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'billing', label: 'My Bills', icon: FileText },
    { id: 'support', label: 'Support', icon: Settings },
  ];

  const menuItems = userRole === 'admin' ? adminMenuItems : tenantMenuItems;

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-blue-600 text-white rounded-lg shadow-lg"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <div
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-gray-800">Smart Dorm</h1>
          <p className="text-sm text-gray-500 mt-1">
            {userRole === 'admin' ? 'Admin Portal' : 'Student Portal'}
          </p>
        </div>

        <nav className="p-4">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-all ${
                  activeTab === item.id
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-semibold">
                {userRole === 'admin'
                  ? 'A'
                  : (userName && userName.trim().charAt(0).toUpperCase()) || 'U'}
              </span>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">
                {userRole === 'admin' ? 'Admin User' : userName || 'Tenant'}
              </p>
              <p className="text-xs text-gray-500">
                {userRole === 'admin' ? 'Administrator' : 'Tenant'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
        />
      )}
    </>
  );
}
