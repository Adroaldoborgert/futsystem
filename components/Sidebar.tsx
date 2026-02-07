
import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Target, 
  CircleDollarSign, 
  Settings, 
  LogOut, 
  Building2,
  Tags,
  BarChart3,
  MessageSquare,
  CalendarDays
} from 'lucide-react';
import { UserRole } from '../types';

interface SidebarProps {
  role: UserRole;
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ role, currentPath, onNavigate, onLogout }) => {
  const masterLinks = [
    { name: 'Controle MRR', path: 'master-dashboard', icon: LayoutDashboard },
    { name: 'Gestão de Unidades', path: 'master-units', icon: Building2 },
    { name: 'Gestão de Planos', path: 'master-plans', icon: Tags },
    { name: 'Financeiro SaaS', path: 'master-finance', icon: BarChart3 },
  ];

  const schoolLinks = [
    { name: 'Dashboard', path: 'school-dashboard', icon: LayoutDashboard },
    { name: 'Atletas', path: 'athletes', icon: Users },
    { name: 'Aulas Experimentais', path: 'leads', icon: CalendarDays },
    { name: 'Financeiro', path: 'finance', icon: CircleDollarSign },
    { name: 'WhatsApp', path: 'whatsapp', icon: MessageSquare },
    { name: 'Configurações', path: 'settings', icon: Settings },
  ];

  const links = role === UserRole.MASTER ? masterLinks : schoolLinks;

  return (
    <aside className="w-64 h-screen bg-white border-r border-slate-200 flex flex-col fixed left-0 top-0 z-40">
      <div className="p-6">
        <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2">
          <div className="bg-indigo-600 text-white p-1 rounded">EP</div>
          EscolinhaPro
        </h1>
      </div>

      <nav className="flex-1 px-4 py-2 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = currentPath === link.path;
          return (
            <button
              key={link.path}
              onClick={() => onNavigate(link.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                isActive 
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon size={20} />
              {link.name}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut size={20} />
          Sair do Sistema
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
