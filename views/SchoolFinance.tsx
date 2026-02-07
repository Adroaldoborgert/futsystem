
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  DollarSign, 
  CheckCircle2, 
  MessageCircle, 
  Edit2, 
  Trash2, 
  Calendar,
  Filter,
  X,
  AlertCircle,
  Clock,
  ChevronDown,
  RefreshCw,
  Zap
} from 'lucide-react';
import { Transaction, Athlete } from '../types';

interface SchoolFinanceProps {
  transactions: Transaction[];
  athletes: Athlete[];
  onUpdateTransaction: (id: string, updates: Partial<Transaction>) => void;
  onDeleteTransaction: (id: string) => void;
  onAddTransaction: (trans: Partial<Transaction>) => void;
  onGenerateBulk?: (month: string, year: string, dueDay: number) => void;
  onRemoveBulk?: (month: string, year: string) => void;
}

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
];

const YEARS = [2024, 2025, 2026, 2027];

const SchoolFinance: React.FC<SchoolFinanceProps> = ({ 
  transactions, 
  athletes, 
  onUpdateTransaction, 
  onDeleteTransaction,
  onAddTransaction,
  onGenerateBulk,
  onRemoveBulk
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'recurrent'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isRemoveBulkModalOpen, setIsRemoveBulkModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  
  // Estados para geração em massa
  const [bulkMonth, setBulkMonth] = useState(MONTHS[new Date().getMonth()]);
  const [bulkYear, setBulkYear] = useState(new Date().getFullYear().toString());
  const [bulkDueDay, setBulkDueDay] = useState(10);

  // Estados para remoção em massa
  const [removeMonth, setRemoveMonth] = useState(MONTHS[new Date().getMonth()]);
  const [removeYear, setRemoveYear] = useState(new Date().getFullYear().toString());

  // Estados individuais
  const [compMonth, setCompMonth] = useState(MONTHS[new Date().getMonth()]);
  const [compYear, setCompYear] = useState(new Date().getFullYear().toString());

  const [formData, setFormData] = useState<Partial<Transaction>>({
    athleteId: '',
    athleteName: '',
    amount: 0,
    dueDate: new Date().toISOString().split('T')[0],
    competenceDate: `${MONTHS[new Date().getMonth()]}/${new Date().getFullYear()}`,
    status: 'pending'
  });

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      competenceDate: `${compMonth}/${compYear}`
    }));
  }, [compMonth, compYear]);

  const processedTransactions = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return transactions.map(t => {
      if (t.status === 'pending') {
        const dueDate = new Date(t.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        if (dueDate < today) return { ...t, status: 'overdue' as const };
      }
      return t;
    });
  }, [transactions]);

  const athletesToBill = useMemo(() => {
    const competence = `${bulkMonth}/${bulkYear}`;
    return athletes.filter(a => {
      if (a.status !== 'active') return false;
      const alreadyBilled = transactions.some(t => t.athleteId === a.id && t.competenceDate === competence);
      return !alreadyBilled;
    });
  }, [athletes, transactions, bulkMonth, bulkYear]);

  const transactionsToRemove = useMemo(() => {
    const competence = `${removeMonth}/${removeYear}`;
    return transactions.filter(t => t.competenceDate === competence);
  }, [transactions, removeMonth, removeYear]);

  const totals = useMemo(() => {
    return {
      total: processedTransactions.reduce((acc, t) => acc + t.amount, 0),
      received: processedTransactions.filter(t => t.status === 'paid').reduce((acc, t) => acc + t.amount, 0),
      toReceive: processedTransactions.filter(t => t.status === 'pending').reduce((acc, t) => acc + t.amount, 0),
      overdue: processedTransactions.filter(t => t.status === 'overdue').reduce((acc, t) => acc + t.amount, 0)
    };
  }, [processedTransactions]);

  const filteredTransactions = useMemo(() => {
    return processedTransactions.filter(t => {
      const matchesSearch = t.athleteName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'Todos' || 
        (statusFilter === 'Pago' && t.status === 'paid') ||
        (statusFilter === 'Em Aberto' && t.status === 'pending') ||
        (statusFilter === 'Atrasado' && t.status === 'overdue');
      return matchesSearch && matchesStatus;
    });
  }, [processedTransactions, searchTerm, statusFilter]);

  const handleQuickPay = (id: string) => {
    onUpdateTransaction(id, { status: 'paid', paymentDate: new Date().toISOString().split('T')[0] });
  };

  const handleWhatsApp = (trans: Transaction) => {
    const athlete = athletes.find(a => a.id === trans.athleteId);
    if (!athlete) return;
    const phone = athlete.parentPhone.replace(/\D/g, '');
    const message = encodeURIComponent(`Olá ${athlete.parentName}, lembramos que a mensalidade de ${athlete.name} referente a ${trans.competenceDate} está pendente. Valor: R$ ${trans.amount.toFixed(2)}.`);
    window.open(`https://wa.me/55${phone}?text=${message}`, '_blank');
  };

  const handleOpenEdit = (trans: Transaction) => {
    setEditingTransaction(trans);
    const [m, y] = trans.competenceDate.split('/');
    if (m && y) { setCompMonth(m); setCompYear(y); }
    setFormData({ ...trans });
    setIsModalOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingTransaction(null);
    const now = new Date();
    setCompMonth(MONTHS[now.getMonth()]);
    setCompYear(now.getFullYear().toString());
    setFormData({
      athleteId: '', athleteName: '', amount: 50,
      dueDate: new Date().toISOString().split('T')[0],
      status: 'pending',
      competenceDate: `${MONTHS[now.getMonth()]}/${now.getFullYear()}`
    });
    setIsModalOpen(true);
  };

  const handleConfirmBulk = () => {
    if (onGenerateBulk) {
      onGenerateBulk(bulkMonth, bulkYear, bulkDueDay);
      setIsBulkModalOpen(false);
      setActiveTab('list');
    }
  };

  const handleConfirmRemoveBulk = () => {
    if (onRemoveBulk) {
      onRemoveBulk(removeMonth, removeYear);
      setIsRemoveBulkModalOpen(false);
      setActiveTab('list');
    }
  };

  const openDeleteConfirm = (trans: Transaction) => {
    setTransactionToDelete(trans);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDeleteIndividual = () => {
    if (transactionToDelete) {
      onDeleteTransaction(transactionToDelete.id);
      setIsDeleteConfirmOpen(false);
      setTransactionToDelete(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight italic uppercase">Financeiro</h2>
          <p className="text-slate-500 mt-1 font-medium italic">Gestão de mensalidades e fluxo de caixa</p>
        </div>
        <div className="flex gap-3">
            <button 
              onClick={() => setIsRemoveBulkModalOpen(true)}
              className="bg-white border border-red-100 hover:bg-red-50 text-red-500 px-6 py-3 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <Trash2 size={20} /> Remover Cobranças
            </button>
            <button 
              onClick={() => setIsBulkModalOpen(true)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-100 active:scale-95"
            >
              <Zap size={20} /> Gerar Mensalidades
            </button>
            <button 
              onClick={handleOpenAdd}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 active:scale-95"
            >
              <Plus size={20} /> Novo Lançamento
            </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Faturamento Total</p>
          <h3 className="text-2xl font-black text-slate-800 italic">R$ {totals.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-sky-50 rounded-2xl flex items-center justify-center text-sky-500">
            <DollarSign size={24} />
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Recebido</p>
          <h3 className="text-2xl font-black text-slate-800 italic">R$ {totals.received.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500">
            <CheckCircle2 size={24} />
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">A Receber</p>
          <h3 className="text-2xl font-black text-slate-800 italic">R$ {totals.toReceive.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-500">
            <Clock size={24} />
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Inadimplência</p>
          <h3 className="text-2xl font-black text-slate-800 italic">R$ {totals.overdue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
            <AlertCircle size={24} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4">
        <button 
            onClick={() => setActiveTab('list')}
            className={`px-6 py-2 border rounded-full text-sm font-bold transition-all ${activeTab === 'list' ? 'bg-white border-slate-200 text-slate-700 shadow-sm' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
            Lançamentos
        </button>
        <button 
            onClick={() => setActiveTab('recurrent')}
            className={`px-6 py-2 border rounded-full text-sm font-bold transition-all ${activeTab === 'recurrent' ? 'bg-white border-slate-200 text-slate-700 shadow-sm' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
            Projeção Recorrente
        </button>
      </div>

      {activeTab === 'list' ? (
        <>
            <div className="bg-white p-4 rounded-[2rem] shadow-sm border border-slate-100 flex items-center gap-4 flex-wrap">
                <div className="relative flex-1 min-w-[300px]">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                <input 
                    type="text"
                    placeholder="Buscar por aluno..."
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                </div>
                <div className="relative">
                <select 
                    className="appearance-none px-8 py-3 bg-white border border-slate-100 rounded-2xl text-sm font-medium text-slate-600 outline-none pr-10"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >
                    <option>Todos</option>
                    <option>Pago</option>
                    <option>Em Aberto</option>
                    <option>Atrasado</option>
                </select>
                <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
            </div>

            <div className="bg-white p-8 rounded-[2rem] border border-slate-50 shadow-sm space-y-4">
                <h4 className="text-xl font-bold text-slate-800 mb-6 italic uppercase tracking-tighter">Lançamentos Financeiros</h4>
                {filteredTransactions.length > 0 ? filteredTransactions.map((trans) => (
                <div key={trans.id} className="flex items-center justify-between p-4 bg-white border-b border-slate-50 hover:bg-slate-50/50 transition-colors group rounded-xl">
                    <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-800">{trans.athleteName}</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${
                        trans.status === 'paid' ? 'bg-indigo-600 text-white shadow-sm' : 
                        trans.status === 'overdue' ? 'bg-red-500 text-white shadow-sm' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                        {trans.status === 'paid' ? 'Pago' : trans.status === 'overdue' ? 'Atrasado' : 'Em Aberto'}
                        </span>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium italic">
                        <span>Competência: {trans.competenceDate}</span>
                        <span>•</span>
                        <span>Vencimento: {new Date(trans.dueDate).toLocaleDateString('pt-BR')}</span>
                    </div>
                    </div>
                    <div className="flex items-center gap-8">
                    <div className="text-lg font-black text-slate-800 italic">R$ {trans.amount.toFixed(2)}</div>
                    <div className="flex items-center gap-2">
                        {trans.status !== 'paid' && (
                        <>
                            <button onClick={() => handleQuickPay(trans.id)} title="Confirmar Pagamento" className="p-2 text-emerald-500 hover:bg-emerald-100/50 rounded-xl transition-all active:scale-90">
                                <CheckCircle2 size={20} />
                            </button>
                            <button onClick={() => handleWhatsApp(trans)} title="Cobrar WhatsApp" className="p-2 text-emerald-600 hover:bg-emerald-100/50 rounded-xl transition-all active:scale-90">
                                <MessageCircle size={20} />
                            </button>
                        </>
                        )}
                        <button onClick={() => handleOpenEdit(trans)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all active:scale-90" title="Editar Lançamento">
                            <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => openDeleteConfirm(trans)} 
                          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all active:scale-90" 
                          title="Excluir Lançamento Individual"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                    </div>
                </div>
                )) : (
                <div className="text-center py-10 italic text-slate-400">Nenhum lançamento encontrado.</div>
                )}
            </div>
        </>
      ) : (
          <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center gap-4 p-6 bg-indigo-50 rounded-3xl border border-indigo-100">
                  <div className="bg-white p-3 rounded-2xl text-indigo-600 shadow-sm">
                      <RefreshCw size={24} className="animate-spin-slow" />
                  </div>
                  <div>
                      <h4 className="font-bold text-indigo-900 italic">Projeção e Automação Recorrente</h4>
                      <p className="text-sm text-indigo-700/80">O sistema auxilia na geração de cobranças mensais baseada nos alunos ativos.</p>
                  </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                      <h5 className="font-bold text-slate-800 italic uppercase text-[10px] tracking-widest">Geração para Próxima Competência</h5>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                          <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500">Mês Selecionado</span>
                              <span className="font-bold text-slate-800 uppercase italic">{bulkMonth} / {bulkYear}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500">Alunos Pendentes</span>
                              <span className="font-bold text-slate-800">{athletesToBill.length} de {athletes.filter(a => a.status === 'active').length}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-500">Vencimento Padrão</span>
                              <span className="font-bold text-slate-800">Dia {bulkDueDay}</span>
                          </div>
                          <div className="flex gap-2">
                              <button 
                                onClick={() => setIsBulkModalOpen(true)}
                                className="flex-1 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-95 italic"
                              >
                                Configurar e Gerar
                              </button>
                              <button 
                                onClick={() => setIsRemoveBulkModalOpen(true)}
                                className="px-6 py-4 bg-white border border-red-100 text-red-500 font-bold rounded-2xl hover:bg-red-50 transition-all active:scale-95 shadow-sm"
                                title="Limpar Competência"
                              >
                                <Trash2 size={20} />
                              </button>
                          </div>
                      </div>
                  </div>
                  <div className="space-y-4">
                      <h5 className="font-bold text-slate-800 italic uppercase text-[10px] tracking-widest">Status de Lançamentos</h5>
                      <div className="space-y-2">
                          {MONTHS.slice(new Date().getMonth() - 2, new Date().getMonth() + 1).map(m => (
                              <div key={m} className="flex items-center justify-between p-4 bg-white border border-slate-50 rounded-2xl shadow-sm">
                                  <span className="text-sm font-bold text-slate-600 uppercase italic">{m}/{new Date().getFullYear()}</span>
                                  {transactions.some(t => t.competenceDate === `${m}/${new Date().getFullYear()}`) ? (
                                    <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-tighter shadow-sm border border-emerald-100">Lançado</span>
                                  ) : (
                                    <span className="text-[10px] font-black text-slate-300 bg-slate-50 px-3 py-1 rounded-full uppercase tracking-tighter">Vazio</span>
                                  )}
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Modal: Geração em Massa */}
      {isBulkModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in duration-200">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                      <div>
                          <h3 className="text-xl font-bold text-slate-800 italic uppercase tracking-tighter">Gerar Mensalidades em Massa</h3>
                          <p className="text-xs text-slate-500">Isso criará cobranças para todos os alunos ativos sem lançamento neste mês.</p>
                      </div>
                      <button onClick={() => setIsBulkModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                          <X size={24} />
                      </button>
                  </div>
                  <div className="p-8 space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Competência</label>
                              <div className="flex gap-2">
                                  <select className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none italic" value={bulkMonth} onChange={e => setBulkMonth(e.target.value)}>
                                      {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                                  </select>
                                  <select className="w-24 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none italic font-bold" value={bulkYear} onChange={e => setBulkYear(e.target.value)}>
                                      {YEARS.map(y => <option key={y} value={y.toString()}>{y}</option>)}
                                  </select>
                              </div>
                          </div>
                          <div className="space-y-1.5">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Dia de Vencimento</label>
                              <input type="number" min="1" max="28" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-black italic text-indigo-600" value={bulkDueDay} onChange={e => setBulkDueDay(Number(e.target.value))} />
                          </div>
                      </div>
                      <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-3">
                          <h6 className="font-bold text-emerald-900 flex items-center gap-2 italic"><Zap size={16} /> Resumo:</h6>
                          <div className="space-y-1 text-sm text-emerald-800">
                              <p>• <strong>{athletesToBill.length}</strong> cobranças serão geradas.</p>
                              <p>• Competência: <strong className="uppercase">{bulkMonth}/{bulkYear}</strong></p>
                              <p>• Total previsto: <strong>R$ {athletesToBill.reduce((acc, a) => acc + 50, 0).toFixed(2)}</strong></p>
                          </div>
                          {athletesToBill.length === 0 && (
                              <p className="text-xs text-red-500 font-bold mt-2">Atenção: Não há novos alunos pendentes para este período.</p>
                          )}
                      </div>
                      <div className="flex gap-4">
                          <button onClick={() => setIsBulkModalOpen(false)} className="flex-1 py-4 text-slate-600 font-bold hover:bg-slate-50 rounded-2xl transition-all">Cancelar</button>
                          <button 
                            disabled={athletesToBill.length === 0}
                            onClick={handleConfirmBulk} 
                            className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-50 active:scale-95 italic disabled:opacity-50"
                          >
                            Gerar {athletesToBill.length} Mensalidades
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Modal: Remoção em Massa */}
      {isRemoveBulkModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in duration-200">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-red-50">
                      <div>
                          <h3 className="text-xl font-bold text-red-800 italic uppercase tracking-tighter">Limpar Competência Inteira</h3>
                          <p className="text-xs text-red-600">Remova todas as cobranças geradas para um mês específico.</p>
                      </div>
                      <button onClick={() => setIsRemoveBulkModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                          <X size={24} />
                      </button>
                  </div>
                  <div className="p-8 space-y-6">
                      <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Escolha a Competência</label>
                          <div className="flex gap-2">
                              <select className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none italic" value={removeMonth} onChange={e => setRemoveMonth(e.target.value)}>
                                  {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                              </select>
                              <select className="w-24 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none italic font-bold" value={removeYear} onChange={e => setRemoveYear(e.target.value)}>
                                  {YEARS.map(y => <option key={y} value={y.toString()}>{y}</option>)}
                              </select>
                          </div>
                      </div>
                      <div className="p-6 bg-red-50 rounded-2xl border border-red-100 space-y-3">
                          <h6 className="font-bold text-red-900 flex items-center gap-2 italic text-sm"><AlertCircle size={16} /> Cuidado: Ação Irreversível</h6>
                          <div className="space-y-1 text-sm text-red-800">
                              <p>• <strong>{transactionsToRemove.length}</strong> cobranças serão apagadas.</p>
                              <p>• Competência alvo: <strong className="uppercase">{removeMonth}/{removeYear}</strong></p>
                          </div>
                          {transactionsToRemove.length === 0 && (
                              <p className="text-xs text-slate-500 italic mt-2">Nenhum lançamento encontrado para este período.</p>
                          )}
                      </div>
                      <div className="flex gap-4">
                          <button onClick={() => setIsRemoveBulkModalOpen(false)} className="flex-1 py-4 text-slate-600 font-bold hover:bg-slate-50 rounded-2xl transition-all">Cancelar</button>
                          <button 
                            disabled={transactionsToRemove.length === 0}
                            onClick={handleConfirmRemoveBulk} 
                            className="flex-1 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-50 active:scale-95 italic disabled:opacity-50"
                          >
                            Excluir {transactionsToRemove.length} Lançamentos
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Modal: Confirmação de Exclusão Individual (Customizado) */}
      {isDeleteConfirmOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4">
              <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200 border border-red-50">
                  <div className="p-8 text-center space-y-6">
                      <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
                          <Trash2 size={40} />
                      </div>
                      <div>
                          <h3 className="text-2xl font-black text-slate-800 italic uppercase tracking-tighter">Atenção Crítica</h3>
                          <p className="text-slate-500 mt-2 font-medium">
                              Você tem certeza que deseja remover a cobrança de <strong className="text-slate-700"> {transactionToDelete?.athleteName}</strong>?
                          </p>
                          <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center text-sm font-bold">
                              <span className="text-slate-400 uppercase tracking-widest text-[10px]">Valor</span>
                              <span className="text-red-600 italic">R$ {transactionToDelete?.amount.toFixed(2)}</span>
                          </div>
                      </div>
                      
                      <div className="flex gap-3 pt-2">
                          <button 
                            onClick={() => setIsDeleteConfirmOpen(false)} 
                            className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-95 shadow-sm"
                          >
                            Cancelar
                          </button>
                          <button 
                            onClick={confirmDeleteIndividual}
                            className="flex-1 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-100 italic active:scale-95"
                          >
                            Sim, Remover
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Modal: Cadastro Individual */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 flex justify-between items-center border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800 italic uppercase tracking-tighter">{editingTransaction ? 'Editar Lançamento' : 'Novo Lançamento Individual'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); editingTransaction ? onUpdateTransaction(editingTransaction.id, formData) : onAddTransaction(formData); setIsModalOpen(false); }} className="p-8 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Aluno</label>
                <div className="relative">
                  <select required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none appearance-none pr-10 font-bold italic" value={formData.athleteId} onChange={e => { const ath = athletes.find(a => a.id === e.target.value); setFormData({...formData, athleteId: e.target.value, athleteName: ath?.name || ''}) }}>
                    <option value="">Selecione um aluno...</option>
                    {athletes.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Valor (R$)</label>
                  <input required type="number" step="0.01" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-black italic text-indigo-600" value={formData.amount} onChange={e => setFormData({...formData, amount: Number(e.target.value)})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Vencimento</label>
                  <input required type="date" className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-slate-600" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Competência</label>
                <div className="grid grid-cols-2 gap-2">
                  <select className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none italic" value={compMonth} onChange={e => setCompMonth(e.target.value)}>
                      {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <select className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none italic font-bold" value={compYear} onChange={e => setCompYear(e.target.value)}>
                      {YEARS.map(y => <option key={y} value={y.toString()}>{y}</option>)}
                  </select>
                </div>
              </div>
              <div className="pt-4 flex gap-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 text-slate-600 font-bold hover:bg-slate-50 rounded-2xl transition-all">Cancelar</button>
                <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 italic">
                  Confirmar Lançamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolFinance;
