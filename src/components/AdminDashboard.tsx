import { useEffect, useState, useCallback } from 'react';
import { Zap, Droplet, DollarSign, Users, AlertCircle, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import StatsCard from './StatsCard';
import RoomCard from './RoomCard';

interface Room {
  id: string;
  room_number: string;
  floor: number;
  building: string;
  status: string;
  power_status: boolean;
  tenant_id: string | null;
  tenant_name?: string;
  current_electricity?: number;
  current_water?: number;
}

interface Alert {
  id: string;
  message: string;
  severity: string;
  created_at: string;
}

export default function AdminDashboard({ activeTab }: { activeTab: string }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState({
    totalElectricity: 0,
    totalWater: 0,
    unpaidBills: 0,
    occupancyRate: 0,
    activeAlerts: 0,
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const { data: roomsData } = await supabase
        .from('rooms')
        .select(`
          *,
          users:tenant_id (full_name)
        `);

      const { data: latestReadings } = await supabase
        .from('utility_readings')
        .select('room_id, electricity_kwh, water_liters')
        .order('timestamp', { ascending: false });

      const roomsWithReadings = roomsData?.map(room => {
        const reading = latestReadings?.find(r => r.room_id === room.id);
        return {
          ...room,
          tenant_name: room.users?.full_name,
          current_electricity: reading?.electricity_kwh || 0,
          current_water: reading?.water_liters || 0,
        };
      }) || [];

      setRooms(roomsWithReadings);

      const totalElectricity = latestReadings?.reduce((sum, r) => sum + parseFloat(r.electricity_kwh || 0), 0) || 0;
      const totalWater = latestReadings?.reduce((sum, r) => sum + parseFloat(r.water_liters || 0), 0) || 0;

      const { data: billingData } = await supabase
        .from('billing_records')
        .select('total_amount')
        .eq('status', 'unpaid');

      const unpaidBills = billingData?.reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0) || 0;

      const occupiedRooms = roomsData?.filter(r => r.status === 'occupied').length || 0;
      const totalRooms = roomsData?.length || 1;
      const occupancyRate = (occupiedRooms / totalRooms) * 100;

      const { data: alertsData } = await supabase
        .from('alerts')
        .select('*')
        .eq('is_resolved', false)
        .order('created_at', { ascending: false });

      setAlerts(alertsData || []);

      setStats({
        totalElectricity,
        totalWater: totalWater / 1000,
        unpaidBills,
        occupancyRate,
        activeAlerts: alertsData?.length || 0,
      });

      const { data: historicalData } = await supabase
        .from('utility_readings')
        .select('timestamp, electricity_kwh, water_liters')
        .order('timestamp', { ascending: true })
        .limit(30);

      const groupedData = historicalData?.reduce((acc: any, reading) => {
        const date = new Date(reading.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!acc[date]) {
          acc[date] = { date, electricity: 0, water: 0, count: 0 };
        }
        acc[date].electricity += parseFloat(reading.electricity_kwh || 0);
        acc[date].water += parseFloat(reading.water_liters || 0) / 1000;
        acc[date].count += 1;
        return acc;
      }, {});

      const chartDataArray = Object.values(groupedData || {}).map((item: any) => ({
        date: item.date,
        electricity: (item.electricity / item.count).toFixed(1),
        water: (item.water / item.count).toFixed(1),
      }));

      setChartData(chartDataArray.slice(-7));
      setLoading(false);
    } catch (error) {
      console.error('Error loading data:', error);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const channel = supabase
      .channel('admin-dashboard')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'utility_readings' },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'billing_records' },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms' },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts' },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const handlePowerToggle = async (roomId: string, newStatus: boolean) => {
    try {
      // First, update the room's power status
      const { error: roomError } = await supabase
        .from('rooms')
        .update({ power_status: newStatus })
        .eq('id', roomId);

      if (roomError) {
        throw roomError;
      }

      // Then, update the existing power cutoff event row for this room (manually created in the DB)
      if (!newStatus) {
        // Power is being cut off - update cutoff timestamp and clear any previous restore
        const { error: eventCutoffError } = await supabase
          .from('power_cutoff_events')
          .update({
            cutoff_at: new Date().toISOString(),
            restored_at: null,
            status: 'off',
          })
          .eq('room_id', roomId);

        if (eventCutoffError) {
          throw eventCutoffError;
        }
      } else {
        // Power is being restored - update restore timestamp on the existing row
        const { error: eventRestoreError } = await supabase
          .from('power_cutoff_events')
          .update({
            restored_at: new Date().toISOString(),
            status: 'on',
          })
          .eq('room_id', roomId);

        if (eventRestoreError) {
          throw eventRestoreError;
        }
      }

      // Finally, update local state so the UI reflects the new power status
      setRooms(
        rooms.map((room) =>
          room.id === roomId ? { ...room, power_status: newStatus } : room
        )
      );
    } catch (error) {
      console.error('Error toggling power:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (activeTab === 'dashboard') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-1">Dashboard Overview</h2>
          <p className="text-gray-500">Building-wide utility monitoring and management</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Total Electricity"
            value={`${stats.totalElectricity.toFixed(1)} kWh`}
            icon={Zap}
            change="+12% from last month"
            changeType="positive"
            color="blue"
          />
          <StatsCard
            title="Total Water"
            value={`${stats.totalWater.toFixed(1)} m³`}
            icon={Droplet}
            change="+5% from last month"
            changeType="positive"
            color="blue"
          />
          <StatsCard
            title="Unpaid Bills"
            value={`$${stats.unpaidBills.toFixed(2)}`}
            icon={DollarSign}
            change="-8% from last month"
            changeType="positive"
            color="green"
          />
          <StatsCard
            title="Occupancy Rate"
            value={`${stats.occupancyRate.toFixed(0)}%`}
            icon={Users}
            change={`${rooms.filter(r => r.status === 'occupied').length}/${rooms.length} rooms`}
            changeType="neutral"
            color="orange"
          />
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-800">Utility Trends (Last 7 Days)</h3>
              <p className="text-sm text-gray-500">Building-wide average consumption</p>
            </div>
            <TrendingUp className="text-blue-600" size={24} />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="electricity"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Electricity (kWh)"
              />
              <Line
                type="monotone"
                dataKey="water"
                stroke="#06b6d4"
                strokeWidth={2}
                name="Water (m³)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {alerts.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="text-orange-500" size={24} />
              <h3 className="text-lg font-bold text-gray-800">Active Alerts ({alerts.length})</h3>
            </div>
            <div className="space-y-3">
              {alerts.map(alert => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-lg border-l-4 ${
                    alert.severity === 'high'
                      ? 'bg-red-50 border-red-500'
                      : alert.severity === 'medium'
                      ? 'bg-orange-50 border-orange-500'
                      : 'bg-blue-50 border-blue-500'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-800">{alert.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(alert.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'monitoring') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-1">Room Monitoring</h2>
          <p className="text-gray-500">Real-time utility consumption and remote control</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map(room => (
            <RoomCard
              key={room.id}
              roomNumber={room.room_number}
              floor={room.floor}
              building={room.building}
              status={room.status}
              powerStatus={room.power_status}
              electricityKwh={room.current_electricity || 0}
              waterLiters={room.current_water || 0}
              tenantName={room.tenant_name}
              onPowerToggle={(newStatus) => handlePowerToggle(room.id, newStatus)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="text-center py-12">
      <p className="text-gray-500">Select a tab from the sidebar</p>
    </div>
  );
}
