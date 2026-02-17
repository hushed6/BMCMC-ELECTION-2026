
import React from 'react';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  colorClass: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({ label, value, icon, colorClass }) => {
  return (
    <div className={`p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] flex flex-col gap-4 md:gap-6 transition-all duration-300 hover:translate-y-[-6px] hover:shadow-2xl border border-primary-100 shadow-sm ${colorClass}`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] md:text-sm font-black uppercase tracking-widest text-black line-clamp-1">{label}</span>
        {icon && <div className="scale-100 md:scale-125 opacity-80 text-maroon-800">{icon}</div>}
      </div>
      <div>
        <p className="text-2xl md:text-4xl font-black text-black tracking-tighter truncate">{value}</p>
      </div>
    </div>
  );
};
