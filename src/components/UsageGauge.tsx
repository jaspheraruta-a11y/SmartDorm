interface UsageGaugeProps {
  label: string;
  value: number;
  max: number;
  unit: string;
  color?: string;
}

export default function UsageGauge({
  label,
  value,
  max,
  unit,
  color = 'blue',
}: UsageGaugeProps) {
  const percentage = Math.min((value / max) * 100, 100);
  const circumference = 2 * Math.PI * 70;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const colorClasses = {
    blue: { stroke: '#3B82F6', bg: '#DBEAFE' },
    green: { stroke: '#10B981', bg: '#D1FAE5' },
    orange: { stroke: '#F59E0B', bg: '#FEF3C7' },
  };

  const colors = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48">
        <svg className="transform -rotate-90" width="192" height="192">
          <circle
            cx="96"
            cy="96"
            r="70"
            stroke={colors.bg}
            strokeWidth="12"
            fill="none"
          />
          <circle
            cx="96"
            cy="96"
            r="70"
            stroke={colors.stroke}
            strokeWidth="12"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-3xl font-bold text-gray-800">{value.toFixed(1)}</p>
          <p className="text-sm text-gray-500">{unit}</p>
        </div>
      </div>
      <p className="mt-4 text-lg font-medium text-gray-700">{label}</p>
      <p className="text-sm text-gray-500">Max: {max} {unit}</p>
    </div>
  );
}
