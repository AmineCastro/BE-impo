
import React from 'react';
import { TreePine, ShieldCheck, MapPin, ChevronRight, User as UserIcon } from 'lucide-react';
import { User, UserRole } from '../types';
import { DRAENF_LIST } from '../constants';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const handleSelectCentral = () => {
    onLogin({
      username: 'admin_central',
      displayName: 'Direction Centrale',
      role: 'CENTRAL'
    });
  };

  const handleSelectRegional = (region: string) => {
    onLogin({
      username: `dranef_${region.toLowerCase().replace(/\s+/g, '_')}`,
      displayName: `DRANEF ${region}`,
      role: 'REGIONAL',
      region: region
    });
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center py-16 px-6 relative overflow-x-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 p-20 opacity-[0.02] pointer-events-none">
        <TreePine size={600} />
      </div>
      <div className="absolute bottom-0 left-0 p-20 opacity-[0.02] pointer-events-none rotate-180">
        <TreePine size={400} />
      </div>

      <div className="w-full max-w-6xl z-10 space-y-12">
        {/* Header Section */}
        <div className="text-center space-y-6">
          <div className="bg-emerald-900 w-20 h-20 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-emerald-200 mx-auto mb-8">
            <TreePine className="text-white" size={40} />
          </div>
          <div className="space-y-2">
            <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none font-poppins">
              SILVAPLAN <span className="text-emerald-600">CLOUD</span>
            </h1>
            <p className="text-[11px] text-slate-400 font-black uppercase tracking-[0.5em]">Sélectionnez votre direction de rattachement</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10">
          {/* Admin / Central Access */}
          <div className="lg:col-span-4 space-y-6">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">Accès Administration</h2>
            <button 
              onClick={handleSelectCentral}
              className="w-full group bg-slate-900 p-10 rounded-[3rem] text-left border border-slate-800 shadow-2xl hover:bg-black transition-all duration-500 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
                <ShieldCheck size={100} className="text-white" />
              </div>
              <div className="relative z-10 space-y-4">
                <div className="bg-emerald-500/20 w-12 h-12 rounded-2xl flex items-center justify-center">
                  <UserIcon className="text-emerald-400" size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-tight font-poppins">Direction Centrale</h3>
                  <p className="text-slate-500 text-xs font-bold uppercase mt-1">Accès total • Supervision nationale</p>
                </div>
                <div className="flex items-center gap-2 text-emerald-400 text-[10px] font-black uppercase tracking-widest pt-4">
                  Se connecter <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>
          </div>

          {/* Regional Access */}
          <div className="lg:col-span-8 space-y-6">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">Directions Régionales (DRANEF)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DRAENF_LIST.map((region) => (
                <button
                  key={region}
                  onClick={() => handleSelectRegional(region)}
                  className="group flex items-center justify-between p-6 bg-white border border-slate-200 rounded-3xl hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-slate-50 p-3 rounded-2xl group-hover:bg-emerald-50 group-hover:text-emerald-600 text-slate-400 transition-colors">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-tight leading-tight">{region}</h4>
                      <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5 tracking-wider italic">Accès Régional</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Signature */}
        <div className="pt-16 flex flex-col items-center gap-4">
          <div className="flex gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
          </div>
          <p className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.4em]">Royaume du Maroc • Agence Nationale des Eaux et Forêts • v1.2</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
