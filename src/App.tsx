import { useEffect, useState } from 'react';
import { User, Building2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import AdminDashboard from './components/AdminDashboard';
import TenantDashboard from './components/TenantDashboard';
import { supabase } from './lib/supabase';

function App() {
  const [userRole, setUserRole] = useState<'admin' | 'tenant'>('admin');
  const [activeTab, setActiveTab] = useState('dashboard');
  const tenantId = 'c92e9219-10c9-49ef-ab52-86a14b7e353b';
  const [tenantName, setTenantName] = useState<string | null>('Default Tenant');

  useEffect(() => {
    const loadTenantName = async () => {
      const { data, error } = await supabase
        .from('users')
        .select('full_name')
        .eq('id', tenantId)
        .maybeSingle();

      if (!error && data) {
        setTenantName(data.full_name);
      }
    };

    loadTenantName();
  }, [tenantId]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="fixed top-4 right-4 z-50 flex gap-2">
        <button
          onClick={() => {
            setUserRole('admin');
            setActiveTab('dashboard');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
            userRole === 'admin'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Building2 size={18} />
          Admin View
        </button>
        <button
          onClick={() => {
            setUserRole('tenant');
            setActiveTab('dashboard');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
            userRole === 'tenant'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <User size={18} />
          Tenant View
        </button>
      </div>

      <div className="flex">
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          userRole={userRole}
          userName={userRole === 'tenant' ? tenantName ?? undefined : 'Admin User'}
        />

        <main className="flex-1 p-6 lg:p-8 lg:ml-0">
          <div className="max-w-7xl mx-auto">
            {userRole === 'admin' ? (
              <AdminDashboard activeTab={activeTab} />
            ) : (
              <TenantDashboard activeTab={activeTab} tenantId={tenantId} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
