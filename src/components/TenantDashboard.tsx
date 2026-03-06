import { useEffect, useState } from 'react';
import { Download, AlertCircle, Calendar, DollarSign, ZapOff, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import UsageGauge from './UsageGauge';

interface BillingRecord {
  id: string;
  billing_period_start: string;
  billing_period_end: string;
  electricity_kwh: number;
  water_cubic_meters: number;
  total_amount: number;
  status: string;
  due_date: string;
}

interface UsageHistory {
  month: string;
  electricity: number;
  water: number;
  cost: number;
}

export default function TenantDashboard({ activeTab, tenantId }: { activeTab: string; tenantId: string }) {
  const [currentElectricity, setCurrentElectricity] = useState(0);
  const [currentWater, setCurrentWater] = useState(0);
  const [currentBill, setCurrentBill] = useState<BillingRecord | null>(null);
  const [usageHistory, setUsageHistory] = useState<UsageHistory[]>([]);
  const [roomNumber, setRoomNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isCutOff, setIsCutOff] = useState(false);
  const [cutOffMessage, setCutOffMessage] = useState<string | null>(null);
  const [showCutOffModal, setShowCutOffModal] = useState(true);

  useEffect(() => {
    loadTenantData();
  }, [tenantId]);

  const loadTenantData = async () => {
    try {
      const { data: roomData } = await supabase
        .from('rooms')
        .select('*')
        .eq('tenant_id', tenantId)
        .maybeSingle();

      if (roomData) {
        setRoomId(roomData.id);
        setRoomNumber(roomData.room_number);

        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const { data: readings } = await supabase
          .from('utility_readings')
          .select('electricity_kwh, water_liters')
          .eq('room_id', roomData.id)
          .gte('timestamp', startOfMonth.toISOString());

        if (readings && readings.length > 0) {
          const totals = readings.reduce(
            (acc, reading) => {
              const electricity = Number((reading as any).electricity_kwh) || 0;
              const water = Number((reading as any).water_liters) || 0;
              return {
                electricity: acc.electricity + electricity,
                water: acc.water + water,
              };
            },
            { electricity: 0, water: 0 }
          );

          setCurrentElectricity(totals.electricity);
          setCurrentWater(totals.water);
        } else {
          setCurrentElectricity(0);
          setCurrentWater(0);
        }

        const { data: billingData } = await supabase
          .from('billing_records')
          .select('*')
          .eq('room_id', roomData.id)
          .order('created_at', { ascending: false });

        if (billingData && billingData.length > 0) {
          setCurrentBill(billingData[0]);

          const history = billingData.slice(0, 6).map(bill => ({
            month: new Date(bill.billing_period_start).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
            electricity: parseFloat(bill.electricity_kwh || 0),
            water: parseFloat(bill.water_cubic_meters || 0),
            cost: parseFloat(bill.total_amount || 0),
          }));

          setUsageHistory(history);

          const hasPowerCutOff = roomData.power_status === false;
          setIsCutOff(hasPowerCutOff);

          if (hasPowerCutOff) {
            const latestBill = billingData[0];
            const isOverdue =
              latestBill.status === 'unpaid' &&
              new Date(latestBill.due_date).getTime() < new Date().getTime();

            let reason = 'Your room power has been temporarily cut off by the dorm administration.';

            if (isOverdue) {
              reason =
                `Your power was disconnected because your latest bill ` +
                `for the period ${new Date(latestBill.billing_period_start).toLocaleDateString()} - ` +
                `${new Date(latestBill.billing_period_end).toLocaleDateString()} ` +
                `is overdue and still unpaid.`;
            }

            const callToAction =
              'Pay your bills to restore power. Once your payment is confirmed, power will be automatically re-enabled. ' +
              'If you believe this is a mistake, please contact the dorm administrator immediately.';

            setCutOffMessage(`${reason} ${callToAction}`);
            setShowCutOffModal(true);
          } else {
            setCutOffMessage(null);
          }
        }
      }

      setLoading(false);
    } catch (error) {
      console.error('Error loading tenant data:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!roomId) return;

    const channel = supabase
      .channel(`tenant-room-${roomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'utility_readings', filter: `room_id=eq.${roomId}` },
        () => {
          loadTenantData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'billing_records', filter: `room_id=eq.${roomId}` },
        () => {
          loadTenantData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        () => {
          loadTenantData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  const handleDownloadInvoice = () => {
    alert('Invoice download functionality would be implemented here');
  };

  const handleReportIssue = () => {
    alert('Support ticket functionality would be implemented here');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (activeTab === 'dashboard') {
    return (
      <>
        {isCutOff && cutOffMessage && showCutOffModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
              <button
                onClick={() => setShowCutOffModal(false)}
                className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Close power cut-off notice"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <ZapOff className="text-red-600" size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Power Disconnected</h3>
                  <p className="text-sm text-red-600 font-medium">Pay your bills to restore power.</p>
                </div>
              </div>

              <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-4">
                <p className="text-sm text-red-800 leading-relaxed">{cutOffMessage}</p>
              </div>

              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1 mb-4">
                <li>Review your current bill details in the Billing section.</li>
                <li>Settle any unpaid or overdue balances as soon as possible.</li>
                <li>Keep your contact information updated so admins can reach you about billing issues.</li>
              </ul>

              <button
                onClick={() => setShowCutOffModal(false)}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                I Understand
              </button>
            </div>
          </div>
        )}

        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-1">My Dashboard</h2>
            <p className="text-gray-500">Room {roomNumber} - Current Usage & Billing</p>
          </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-8">
          <h3 className="text-lg font-bold text-gray-800 mb-6 text-center">Real-Time Usage</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-2xl mx-auto">
            <UsageGauge
              label="Electricity"
              value={currentElectricity}
              max={600}
              unit="kWh"
              color="blue"
            />
            <UsageGauge
              label="Water"
              value={currentWater / 1000}
              max={20}
              unit="m³"
              color="blue"
            />
          </div>
        </div>

        {currentBill && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="text-green-600" size={24} />
              <h3 className="text-lg font-bold text-gray-800">Current Billing Statement</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500 mb-1">Amount Due</p>
                <p className="text-2xl font-bold text-gray-800">
                  ${parseFloat(currentBill.total_amount).toFixed(2)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500 mb-1">Due Date</p>
                <p className="text-lg font-semibold text-gray-800">
                  {new Date(currentBill.due_date).toLocaleDateString()}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                    currentBill.status === 'paid'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {currentBill.status.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Electricity ({currentBill.electricity_kwh} kWh @ $0.15/kWh)</span>
                  <span className="font-medium text-gray-800">
                    ${parseFloat(currentBill.electricity_cost).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Water ({currentBill.water_cubic_meters} m³ @ $1.50/m³)</span>
                  <span className="font-medium text-gray-800">
                    ${parseFloat(currentBill.water_cost).toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                onClick={handleDownloadInvoice}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Download size={20} />
                Download Invoice (PDF)
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="text-blue-600" size={24} />
            <h3 className="text-lg font-bold text-gray-800">Usage History</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Month</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Electricity (kWh)</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Water (m³)</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {usageHistory.map((record, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-800">{record.month}</td>
                    <td className="py-3 px-4 text-sm text-gray-800 text-right">
                      {record.electricity.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-800 text-right">
                      {record.water.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-800 text-right">
                      ${record.cost.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

          <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
            <div className="flex items-start gap-4">
              <AlertCircle className="text-blue-600 flex-shrink-0" size={24} />
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800 mb-2">Need Help?</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Report issues with your utility meters or request support from our team.
                </p>
                <button
                  onClick={handleReportIssue}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Report an Issue
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (activeTab === 'billing') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-1">My Bills</h2>
          <p className="text-gray-500">View all your billing statements</p>
        </div>

        <div className="space-y-4">
          {usageHistory.map((record, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800 text-lg">{record.month}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Electricity: {record.electricity.toFixed(1)} kWh | Water: {record.water.toFixed(1)} m³
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-gray-800">${record.cost.toFixed(2)}</p>
                  <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                    PAID
                  </span>
                </div>
              </div>
            </div>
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
