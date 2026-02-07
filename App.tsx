
import React, { useState, useEffect } from 'react';
import { UserRole, AppState, School, SchoolPlan, Athlete, Lead, PlanDefinition, SchoolConfig, Transaction } from './types';
import { PLAN_DEFINITIONS, MOCK_SCHOOLS, MOCK_ATHLETES, MOCK_LEADS } from './constants';
import { supabase, isSupabaseConfigured } from './services/supabase';
import Sidebar from './components/Sidebar';
import MasterDashboard from './views/MasterDashboard';
import MasterUnits from './views/MasterUnits';
import MasterPlans from './views/MasterPlans';
import MasterFinance from './views/MasterFinance';
import SchoolDashboard from './views/SchoolDashboard';
import CRMLeads from './views/CRMLeads';
import Athletes from './views/Athletes';
import SchoolSettings from './views/SchoolSettings';
import SchoolFinance from './views/SchoolFinance';
import { ShieldCheck, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    currentUser: null,
    schools: [],
    athletes: [],
    leads: [],
    transactions: [],
    plans: [],
    impersonatingSchoolId: null,
    schoolConfig: { categories: [], teams: [], monthlyPlans: [] }
  });

  const [currentPath, setCurrentPath] = useState<string>('login');
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    if (!isSupabaseConfigured()) {
      setState(prev => ({ 
        ...prev, 
        schools: MOCK_SCHOOLS, 
        athletes: prev.athletes.length > 0 ? prev.athletes : MOCK_ATHLETES, 
        leads: prev.leads.length > 0 ? prev.leads : MOCK_LEADS, 
        plans: PLAN_DEFINITIONS 
      }));
      return;
    }

    setIsLoading(true);
    const activeSchoolId = state.impersonatingSchoolId || state.currentUser?.schoolId;

    try {
      const { data: schoolsData } = await supabase.from('schools').select('*').order('name');

      let athletesData = [];
      let leadsData = [];
      let transactionsData = [];
      let categories = [];
      let teams = [];
      let monthlyPlans = [];

      if (activeSchoolId) {
        const [athRes, leadRes, transRes, catRes, teamRes, mPlanRes] = await Promise.all([
          supabase.from('athletes').select('*').eq('school_id', activeSchoolId).order('name'),
          supabase.from('leads').select('*').eq('school_id', activeSchoolId).neq('status', 'converted').order('created_at', { ascending: false }),
          supabase.from('transactions').select('*').eq('school_id', activeSchoolId).order('due_date', { ascending: true }),
          supabase.from('school_categories').select('*').eq('school_id', activeSchoolId).order('name'),
          supabase.from('school_teams').select('*').eq('school_id', activeSchoolId).order('name'),
          supabase.from('school_monthly_plans').select('*').eq('school_id', activeSchoolId).order('name')
        ]);

        athletesData = athRes.data || [];
        leadsData = leadRes.data || [];
        transactionsData = transRes.data || [];
        categories = catRes.data || [];
        teams = teamRes.data || [];
        monthlyPlans = mPlanRes.data || [];
      }

      setState(prev => ({
        ...prev,
        plans: PLAN_DEFINITIONS,
        schools: (schoolsData || []).map(s => ({
          id: s.id,
          name: s.name,
          managerName: s.manager_name,
          email: s.email,
          plan: s.plan as SchoolPlan,
          studentCount: s.student_count || 0,
          studentLimit: s.student_limit || 25,
          mrr: Number(s.mrr || 0),
          status: s.status as 'active' | 'inactive',
          createdAt: s.created_at
        })),
        athletes: athletesData.map(a => ({
          id: a.id,
          name: a.name,
          parentName: a.parent_name,
          parentPhone: a.parent_phone,
          birthDate: a.birth_date,
          category: a.category,
          team: a.team,
          plan: a.plan,
          hasUniform: a.has_uniform,
          status: a.status,
          paymentStatus: a.payment_status || 'pending',
          lastPayment: a.last_payment || '',
          enrollmentDate: a.enrollment_date,
          notes: a.notes || ''
        })),
        leads: (leadsData || []).map(l => ({
          id: l.id,
          name: l.name,
          parentName: l.parent_name || '',
          phone: l.phone || '',
          age: l.age || '',
          neighborhood: l.neighborhood || '',
          trialDate: l.trial_date || '',
          trialTime: l.trial_time || '',
          origin: l.origin || 'Outros',
          categoryInterest: l.category_interest || '',
          status: l.status || 'new',
          notes: l.notes || ''
        })),
        transactions: (transactionsData || []).map(t => ({
          id: t.id,
          athleteId: t.athlete_id,
          athleteName: t.athlete_name,
          amount: Number(t.amount),
          status: t.status,
          dueDate: t.due_date,
          competenceDate: t.competence_date,
          paymentDate: t.payment_date
        })),
        schoolConfig: {
          categories: categories.map(c => ({ id: c.id, name: c.name })),
          teams: teams.map(t => ({ id: t.id, name: t.name })),
          monthlyPlans: monthlyPlans.map(mp => ({ id: mp.id, name: mp.name, price: Number(mp.price) }))
        }
      }));
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [state.currentUser?.role, state.currentUser?.schoolId, state.impersonatingSchoolId]);

  const handleUpdateTransaction = async (id: string, updates: Partial<Transaction>) => {
    setIsLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const payload: any = {};
        if (updates.status !== undefined) payload.status = updates.status;
        if (updates.paymentDate !== undefined) payload.payment_date = updates.paymentDate;
        if (updates.amount !== undefined) payload.amount = updates.amount;
        if (updates.dueDate !== undefined) payload.due_date = updates.dueDate;
        if (updates.competenceDate !== undefined) payload.competence_date = updates.competenceDate;
        
        const { error } = await supabase.from('transactions').update(payload).eq('id', id);
        if (error) throw error;
        fetchData();
      } else {
        setState(prev => ({
          ...prev,
          transactions: prev.transactions.map(t => t.id === id ? { ...t, ...updates } : t)
        }));
      }
    } catch (e: any) {
      alert("Erro ao atualizar transação: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateBulkTransactions = async (month: string, year: string, dueDay: number) => {
    const schoolId = state.impersonatingSchoolId || state.currentUser?.schoolId;
    if (!schoolId) return;

    setIsLoading(true);
    try {
      const competence = `${month}/${year}`;
      const activeAthletes = state.athletes.filter(a => a.status === 'active');
      const toBill = activeAthletes.filter(a => !state.transactions.some(t => t.athleteId === a.id && t.competenceDate === competence));

      if (toBill.length === 0) {
        alert("Todos os alunos ativos já possuem cobrança nesta competência.");
        return;
      }

      if (isSupabaseConfigured()) {
        const monthsMap: any = { 'janeiro': 0, 'fevereiro': 1, 'março': 2, 'abril': 3, 'maio': 4, 'junho': 5, 'julho': 6, 'agosto': 7, 'setembro': 8, 'outubro': 9, 'novembro': 10, 'dezembro': 11 };
        const dueDateObj = new Date(parseInt(year), monthsMap[month], dueDay);
        const dueDateString = dueDateObj.toISOString().split('T')[0];

        const payload = toBill.map(a => ({
          school_id: schoolId,
          athlete_id: a.id,
          athlete_name: a.name,
          amount: 50.00,
          status: 'pending',
          due_date: dueDateString,
          competence_date: competence
        }));

        const { error } = await supabase.from('transactions').insert(payload);
        if (error) throw error;
        alert(`${toBill.length} lançamentos gerados com sucesso.`);
        fetchData();
      }
    } catch (e: any) {
      alert("Erro na geração em massa: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveBulkTransactions = async (month: string, year: string) => {
    const schoolId = state.impersonatingSchoolId || state.currentUser?.schoolId;
    if (!schoolId) return;

    setIsLoading(true);
    try {
      const competence = `${month}/${year}`;
      if (isSupabaseConfigured()) {
        const { error } = await supabase.from('transactions').delete().eq('school_id', schoolId).eq('competence_date', competence);
        if (error) throw error;
        fetchData();
      } else {
        setState(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.competenceDate !== competence) }));
      }
    } catch (e: any) {
      alert("Erro ao remover cobranças: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    // Atualização Otimista: remove do estado local imediatamente para a UI reagir na hora
    setState(prev => ({ 
      ...prev, 
      transactions: prev.transactions.filter(t => t.id !== id) 
    }));

    setIsLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.from('transactions').delete().eq('id', id);
        if (error) throw error;
        // Re-sincroniza com o banco para garantir consistência
        fetchData();
      }
    } catch (e: any) {
      console.error("Erro ao excluir no servidor:", e);
      // Caso dê erro, re-sincroniza para trazer o item de volta
      fetchData();
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddTransaction = async (trans: Partial<Transaction>) => {
    const schoolId = state.impersonatingSchoolId || state.currentUser?.schoolId;
    if (!schoolId) return;

    setIsLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const payload = {
          school_id: schoolId,
          athlete_id: trans.athleteId,
          athlete_name: trans.athleteName,
          amount: trans.amount,
          status: trans.status || 'pending',
          due_date: trans.dueDate,
          competence_date: trans.competenceDate
        };
        const { error } = await supabase.from('transactions').insert([payload]);
        if (error) throw error;
        fetchData();
      }
    } catch (e: any) {
      alert("Erro ao salvar lançamento: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (role: UserRole) => {
    const defaultSchoolId = state.schools[0]?.id || '1';
    setState(prev => ({ 
      ...prev, 
      currentUser: { id: 'auth-user', role, schoolId: role === UserRole.SCHOOL_MANAGER ? defaultSchoolId : undefined } 
    }));
    setCurrentPath(role === UserRole.MASTER ? 'master-dashboard' : 'school-dashboard');
  };

  const handleLogout = () => {
    setState(prev => ({ ...prev, currentUser: null, impersonatingSchoolId: null }));
    setCurrentPath('login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {currentPath !== 'login' && (
        <Sidebar role={state.currentUser?.role || UserRole.SCHOOL_MANAGER} currentPath={currentPath} onNavigate={setCurrentPath} onLogout={handleLogout} />
      )}
      <main className={`${currentPath !== 'login' ? 'ml-64' : ''} p-8 relative min-h-screen`}>
        {isLoading && (
          <div className="fixed top-4 right-8 flex items-center gap-2 text-indigo-600 font-bold bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-xl z-[100] border border-indigo-100">
            <Loader2 size={18} className="animate-spin" /> Sincronizando...
          </div>
        )}
        
        {currentPath === 'login' && (
          <div className="fixed inset-0 bg-slate-900 z-[100] flex items-center justify-center p-4">
            <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl w-full max-md text-center border-8 border-slate-800">
                <ShieldCheck size={64} className="mx-auto text-indigo-600 mb-6" />
                <h1 className="text-4xl font-black mb-2 tracking-tighter text-slate-900 italic uppercase">FUTSYSTEM</h1>
                <p className="text-slate-400 mb-8 font-medium uppercase tracking-widest text-[10px]">ERP & CRM Pro</p>
                <div className="space-y-4">
                    <button onClick={() => handleLogin(UserRole.MASTER)} className="w-full py-4 bg-slate-100 font-bold rounded-2xl hover:bg-indigo-600 hover:text-white transition-all transform active:scale-95">Admin Master</button>
                    <button onClick={() => handleLogin(UserRole.SCHOOL_MANAGER)} className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-slate-900 transition-all transform active:scale-95 shadow-xl shadow-indigo-100">Painel do Gestor</button>
                </div>
            </div>
          </div>
        )}

        {currentPath === 'master-dashboard' && <MasterDashboard schools={state.schools} />}
        {currentPath === 'master-units' && (
          <MasterUnits 
            schools={state.schools} 
            plans={state.plans} 
            onImpersonate={(id) => { setState(prev => ({ ...prev, impersonatingSchoolId: id })); setCurrentPath('school-dashboard'); fetchData(); }} 
            onUpdatePlan={async (sid, p) => { if(isSupabaseConfigured()) await supabase.from('schools').update({ plan: p }).eq('id', sid); fetchData(); }} 
            onResetCredentials={() => {}} 
            onAddSchool={async (s) => { if(isSupabaseConfigured()) await supabase.from('schools').insert([s]); fetchData(); }} 
          />
        )}
        {currentPath === 'school-dashboard' && <SchoolDashboard athletes={state.athletes} leads={state.leads} />}
        {currentPath === 'athletes' && (
          <Athletes 
            athletes={state.athletes} 
            config={state.schoolConfig || { categories: [], teams: [], monthlyPlans: [] }}
            onAddAthlete={async (a) => { const sid = state.impersonatingSchoolId || state.currentUser?.schoolId; if(isSupabaseConfigured() && sid) await supabase.from('athletes').insert([{...a, school_id: sid}]); fetchData(); }} 
            onUpdateAthlete={async (id, up) => { if(isSupabaseConfigured()) await supabase.from('athletes').update(up).eq('id', id); fetchData(); }} 
            onDeleteAthlete={async (id) => { if(isSupabaseConfigured()) await supabase.from('athletes').delete().eq('id', id); fetchData(); }}
          />
        )}
        {currentPath === 'leads' && (
          <CRMLeads 
            leads={state.leads} 
            config={state.schoolConfig || { categories: [], teams: [], monthlyPlans: [] }}
            onUpdateStatus={async (id, status) => { if(isSupabaseConfigured()) await supabase.from('leads').update({status}).eq('id', id); fetchData(); }} 
            onAddLead={async (l) => { const sid = state.impersonatingSchoolId || state.currentUser?.schoolId; if(isSupabaseConfigured() && sid) await supabase.from('leads').insert([{...l, school_id: sid}]); fetchData(); }} 
            onUpdateLead={async (id, up) => { if(isSupabaseConfigured()) await supabase.from('leads').update(up).eq('id', id); fetchData(); }}
            onDeleteLead={async (id) => { if(isSupabaseConfigured()) await supabase.from('leads').delete().eq('id', id); fetchData(); }}
            onEnrollLead={() => {}} 
          />
        )}
        {currentPath === 'finance' && (
          <SchoolFinance 
            transactions={state.transactions} 
            athletes={state.athletes}
            onUpdateTransaction={handleUpdateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onAddTransaction={handleAddTransaction}
            onGenerateBulk={handleGenerateBulkTransactions}
            onRemoveBulk={handleRemoveBulkTransactions}
          />
        )}
        {currentPath === 'settings' && (
          <SchoolSettings 
            school={state.schools.find(s => s.id === (state.impersonatingSchoolId || state.currentUser?.schoolId)) || state.schools[0]} 
            config={state.schoolConfig || { categories: [], teams: [], monthlyPlans: [] }} 
            onUpdateSettings={async (up) => { const sid = state.impersonatingSchoolId || state.currentUser?.schoolId; if(isSupabaseConfigured() && sid) await supabase.from('schools').update(up).eq('id', sid); fetchData(); }} 
            onRefresh={fetchData} 
          />
        )}
      </main>
    </div>
  );
};

export default App;
