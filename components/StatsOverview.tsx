
import React from 'react';
import { AllocationRecord } from '../types';
import { Trees, Map, Ruler, Layers } from 'lucide-react';

interface StatsOverviewProps {
  data: AllocationRecord[];
}

const StatsOverview: React.FC<StatsOverviewProps> = ({ data }) => {
  const totalPlants = data.reduce((acc, curr) => acc + curr.nombreAjuste, 0);
  const totalSurface = data.reduce((acc, curr) => acc + curr.supConcernee, 0);
  const totalPerimetres = data.length;
  const uniqueEssences = new Set(data.map(d => d.essenceModifiee)).size;

  const stats = [
    { label: 'Plants Affectés', value: totalPlants.toLocaleString(), icon: <Trees size={20} /> },
    { label: 'Périmètres', value: totalPerimetres, icon: <Map size={20} /> },
    { label: 'Superficie (Ha)', value: totalSurface.toLocaleString(), icon: <Ruler size={20} /> },
    { label: 'Essences', value: uniqueEssences, icon: <Layers size={20} /> },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
      {stats.map((stat, i) => (
        <div key={i} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-slate-50 text-slate-900 rounded-xl">
              {stat.icon}
            </div>
            <div className="h-1.5 w-8 bg-slate-100 rounded-full"></div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
          <h3 className="text-3xl font-black text-slate-900 mt-1 tracking-tighter">{stat.value}</h3>
        </div>
      ))}
    </div>
  );
};

export default StatsOverview;
