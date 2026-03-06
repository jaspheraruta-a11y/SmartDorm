import { Zap, Droplet, Power } from 'lucide-react';
import { useState } from 'react';

interface RoomCardProps {
  roomNumber: string;
  floor: number;
  building: string;
  status: string;
  powerStatus: boolean;
  electricityKwh: number;
  waterLiters: number;
  tenantName?: string;
  onPowerToggle: (newStatus: boolean) => void;
}

export default function RoomCard({
  roomNumber,
  floor,
  building,
  status,
  powerStatus,
  electricityKwh,
  waterLiters,
  tenantName,
  onPowerToggle,
}: RoomCardProps) {
  const [isPowerOn, setIsPowerOn] = useState(powerStatus);
  const [isToggling, setIsToggling] = useState(false);

  const handleToggle = async () => {
    setIsToggling(true);
    const newStatus = !isPowerOn;
    setIsPowerOn(newStatus);
    await onPowerToggle(newStatus);
    setIsToggling(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-5 border border-gray-100 hover:shadow-md transition-all">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800">{roomNumber}</h3>
          <p className="text-sm text-gray-500">
            Floor {floor}, {building}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            status === 'occupied'
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {status}
        </span>
      </div>

      {tenantName && (
        <p className="text-sm text-gray-600 mb-3">Tenant: {tenantName}</p>
      )}

      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-yellow-500" />
            <span className="text-gray-600">Electricity</span>
          </div>
          <span className="font-semibold text-gray-800">
            {electricityKwh.toFixed(1)} kWh
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Droplet size={16} className="text-blue-500" />
            <span className="text-gray-600">Water</span>
          </div>
          <span className="font-semibold text-gray-800">
            {waterLiters.toFixed(0)} L
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <Power size={16} className={isPowerOn ? 'text-green-500' : 'text-red-500'} />
          <span className="text-sm font-medium text-gray-700">Remote Power</span>
        </div>
        <button
          onClick={handleToggle}
          disabled={isToggling || status === 'vacant'}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            isPowerOn ? 'bg-green-500' : 'bg-red-500'
          } ${status === 'vacant' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              isPowerOn ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
