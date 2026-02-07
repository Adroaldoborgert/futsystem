
import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  X, 
  ChevronDown,
  Calendar,
  Phone,
  User as UserIcon,
  Tag
} from 'lucide-react';
import { Athlete, SchoolConfig } from '../types';

interface AthletesProps {
  athletes: Athlete[];
  config: SchoolConfig;
  onAddAthlete: (athlete: Partial<Athlete>) => void;
  onUpdateAthlete: (athleteId: string, updates: Partial<Athlete>) => void;
  onDeleteAthlete: (athleteId: string) => void;
}

const Athletes: React.FC<AthletesProps> = ({ athletes, config, onAddAthlete, onUpdateAthlete, onDeleteAthlete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAthlete, setEditingAthlete] = useState<Athlete | null>(null);

  const [formData, setFormData] = useState<Partial<Athlete>>({
    name: '',
    parentName: '',
    parentPhone: '',
    birthDate: '',
    category: '',
    team: '',
    plan: '',
    hasUniform: false,
    status: 'active',
    enrollmentDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAthlete) {
      // Passar apenas os campos que podem ter mudado, ignorando o ID no payload de update se necessário
      const { id, ...updates } = formData as Athlete;
      onUpdateAthlete(editingAthlete.id, updates);
    } else {
      onAddAthlete(formData);
    }
    closeModal();
  };

  const handleOpenModal = (athlete?: Athlete) => {
    if (athlete) {
      setEditingAthlete(athlete);
      setFormData({ ...athlete });
    } else {
      setEditingAthlete(null);
      setFormData({
        name: '', parentName: '', parentPhone: '', birthDate: '',
        category: '', team: '', plan: '', hasUniform: false,
        status: 'active', enrollmentDate: new Date().toISOString().split('T')[0],
        notes: ''
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAthlete(null);
  };

  const filteredAthletes = athletes.filter(a => 
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.parentPhone && a.parentPhone.includes(searchTerm))
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Alunos Matriculados</h2>
          <p className="text-slate-500">Gestão completa da base de atletas ativos e inativos</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 active:scale-95"
        >
          <Plus size={20} /> Novo Aluno
        </button>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Buscar aluno por nome ou telefone..."
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 border-b border-slate-100">
              <tr>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Atleta / Responsável</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoria / Turma</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Financeiro</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredAthletes.length > 0 ? filteredAthletes.map((athlete) => (
                <tr key={athlete.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="font-bold text-slate-900">{athlete.name}</div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                      <Phone size={12} className="text-slate-400" /> {athlete.parentPhone}
                      <span className="text-slate-300 mx-1">|</span>
                      <UserIcon size={12} className="text-slate-400" /> {athlete.parentName}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex items-center w-fit px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase rounded-lg border border-indigo-100">
                        {athlete.category || 'SEM CAT.'}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">{athlete.team || 'SEM TURMA'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1">
                      <span className={`text-[10px] font-bold uppercase ${
                        athlete.paymentStatus === 'paid' ? 'text-emerald-600' : 
                        athlete.paymentStatus === 'overdue' ? 'text-red-600' : 'text-amber-600'
                      }`}>
                        {athlete.paymentStatus === 'paid' ? '● Em dia' : 
                         athlete.paymentStatus === 'overdue' ? '● Atrasado' : '● Pendente'}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">{athlete.plan}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${athlete.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                      {athlete.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleOpenModal(athlete)} 
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Edit3 size={18}/>
                      </button>
                      <button 
                        onClick={() => onDeleteAthlete(athlete.id)} 
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18}/>
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-8 py-10 text-center text-slate-400 italic">Nenhum aluno encontrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal CRUD Aluno */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="p-6 pb-2 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-slate-800">{editingAthlete ? 'Editar Aluno' : 'Novo Aluno'}</h3>
                <p className="text-xs text-slate-500">Preencha os dados cadastrais da matrícula</p>
              </div>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={24} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 pt-4 space-y-5">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Nome do Aluno *</label>
                  <input required type="text" placeholder="Nome completo" className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Data de Nascimento</label>
                  <input type="date" className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-600" value={formData.birthDate} onChange={e => setFormData({...formData, birthDate: e.target.value})} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Nome do Responsável</label>
                  <input type="text" placeholder="Nome do responsável" className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/10" value={formData.parentName} onChange={e => setFormData({...formData, parentName: e.target.value})} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Telefone do Responsável *</label>
                  <input required type="text" placeholder="(00) 00000-0000" className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/10" value={formData.parentPhone} onChange={e => setFormData({...formData, parentPhone: e.target.value})} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Categoria</label>
                  <div className="relative">
                    <select className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none appearance-none text-slate-600" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                      <option value="">Selecione a categoria</option>
                      {config.categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                    <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Turma</label>
                  <div className="relative">
                    <select className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none appearance-none text-slate-600" value={formData.team} onChange={e => setFormData({...formData, team: e.target.value})}>
                      <option value="">Selecione a turma</option>
                      {config.teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                    </select>
                    <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Plano</label>
                  <div className="relative">
                    <select className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none appearance-none text-slate-600" value={formData.plan} onChange={e => setFormData({...formData, plan: e.target.value})}>
                      <option value="">Selecione o plano</option>
                      {config.monthlyPlans.map(p => <option key={p.id} value={p.name}>{p.name} - R$ {p.price}</option>)}
                    </select>
                    <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700">Data de Matrícula *</label>
                  <input required type="date" className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-600" value={formData.enrollmentDate} onChange={e => setFormData({...formData, enrollmentDate: e.target.value})} />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-2xl">
                  <div>
                    <p className="text-sm font-bold text-slate-700">Uniforme Entregue</p>
                    <p className="text-xs text-slate-400">Marque se o aluno já recebeu o kit</p>
                  </div>
                  <button type="button" onClick={() => setFormData({...formData, hasUniform: !formData.hasUniform})} className={`w-12 h-6 rounded-full transition-colors relative ${formData.hasUniform ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.hasUniform ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-2xl">
                  <div>
                    <p className="text-sm font-bold text-slate-700">Aluno Ativo</p>
                    <p className="text-xs text-slate-400">Desmarque para inativar o acesso</p>
                  </div>
                  <button type="button" onClick={() => setFormData({...formData, status: formData.status === 'active' ? 'inactive' : 'active'})} className={`w-12 h-6 rounded-full transition-colors relative ${formData.status === 'active' ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.status === 'active' ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                  {editingAthlete ? 'Salvar Alterações' : 'Confirmar Matrícula'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Athletes;
