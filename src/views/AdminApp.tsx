import React, { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';
import { formatCurrency } from '../lib/utils';
import { Users, QrCode, PlusCircle, LogOut, X, Store, TrendingUp, Search, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Customer {
  id: number;
  uid: string;
  name: string;
  email: string;
  phone?: string;
  points: number;
  createdAt: string;
}

interface Transaction {
  id: number;
  userId: number;
  type: 'earn' | 'redeem';
  purchaseAmount: number | null;
  pointsAmount: number;
  description: string;
  createdAt: string;
}

export default function AdminApp({ onLogout }: { onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'clientes'>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<'earn' | 'redeem'>('earn');
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  
  // Form state for Transaction
  const [selectedCustomerUid, setSelectedCustomerUid] = useState('');
  const [amount, setAmount] = useState('');
  const [pointsToRedeem, setPointsToRedeem] = useState('');
  
  // Form state for Customer
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');

  const fetchDashboardData = async () => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.transactions) setTransactions(data.transactions);
      if (data.customers) setCustomers(data.customers);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Metrics calc
  const totalSales = transactions.filter(t => t.type === 'earn').reduce((acc, curr) => acc + (curr.purchaseAmount || 0), 0);
  const totalPointsGiven = transactions.filter(t => t.type === 'earn').reduce((acc, curr) => acc + curr.pointsAmount, 0);
  const totalPointsRedeemed = transactions.filter(t => t.type === 'redeem').reduce((acc, curr) => acc + curr.pointsAmount, 0);

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerUid) return alert('Selecione um cliente');
    
    const customer = customers.find(c => c.uid === selectedCustomerUid);
    if (!customer) return alert('Cliente não encontrado');

    const token = await auth.currentUser?.getIdToken();
    let pointsAmount = 0;
    let purchaseAmount = 0;

    if (txModalType === 'earn') {
      purchaseAmount = parseFloat(amount);
      if (isNaN(purchaseAmount) || purchaseAmount <= 0) return;
      pointsAmount = Math.floor(purchaseAmount / 10); // $10 = 1 point
    } else {
      pointsAmount = parseInt(pointsToRedeem, 10);
      if (isNaN(pointsAmount) || pointsAmount <= 0) return;
      if (pointsAmount > customer.points) {
        return alert('Pontos insuficientes!');
      }
    }

    try {
      await fetch('/api/admin/transaction', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          customerUid: selectedCustomerUid,
          type: txModalType,
          purchaseAmount: txModalType === 'earn' ? purchaseAmount : null,
          pointsAmount,
          description: txModalType === 'earn' ? 'Compra no Balcão' : 'Resgate de Prêmio'
        })
      });
      
      setIsTxModalOpen(false);
      setAmount('');
      setPointsToRedeem('');
      setSelectedCustomerUid('');
      fetchDashboardData();
    } catch (e) {
      console.error(e);
      alert('Erro ao registrar transação');
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await auth.currentUser?.getIdToken();
    try {
      await fetch('/api/admin/customers', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          name: newCustomerName,
          email: newCustomerEmail,
          phone: newCustomerPhone
        })
      });
      
      setIsCustomerModalOpen(false);
      setNewCustomerName('');
      setNewCustomerEmail('');
      setNewCustomerPhone('');
      fetchDashboardData();
    } catch (e) {
      console.error(e);
      alert('Erro ao cadastrar cliente');
    }
  };

  const handleDeleteCustomer = async (uid: string) => {
    if (!window.confirm('Tem certeza que deseja apagar este cliente e todas as suas transações?')) return;
    
    const token = await auth.currentUser?.getIdToken();
    try {
      const response = await fetch(`/api/admin/customers/${uid}`, {
        method: 'DELETE',
        headers: { 
          Authorization: `Bearer ${token}` 
        }
      });
      
      const data = await response.json();
      if (!response.ok) {
        alert(data.error || 'Erro ao deletar cliente');
        return;
      }
      
      fetchDashboardData();
    } catch (e) {
      console.error(e);
      alert('Erro ao deletar cliente');
    }
  };

  const openScan = (type: 'earn' | 'redeem') => {
    setTxModalType(type);
    setIsTxModalOpen(true);
  };

  if (loading) return <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center font-bold text-pink-500">Carregando painel...</div>;

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex flex-col text-slate-800 font-sans">
      
      {/* Top Header Bar */}
      <header className="h-16 bg-white border-b border-pink-100 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-pink-400 to-orange-300 rounded-xl flex items-center justify-center text-white font-bold text-lg sm:text-xl">
            S
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-pink-500 tracking-tight flex items-center gap-2">
            GelatoFlow <span className="text-slate-400 font-medium text-lg hidden sm:inline">// Painel Administrativo</span>
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={onLogout} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-white flex items-center justify-center text-slate-500 transition-colors">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col p-4 sm:p-6 overflow-hidden max-w-7xl mx-auto w-full">
        
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-4">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 font-bold rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-pink-100 text-pink-600' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('clientes')}
              className={`px-4 py-2 font-bold rounded-lg transition-colors ${activeTab === 'clientes' ? 'bg-pink-100 text-pink-600' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              Clientes
            </button>
          </div>
        </div>

        {activeTab === 'dashboard' && (
          <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-xl p-4 sm:p-6 flex flex-col overflow-hidden">
            
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 shrink-0">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Vendas Registradas</p>
                <p className="text-xl font-black text-slate-800">{formatCurrency(totalSales)}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Pontos Emitidos</p>
                <p className="text-xl font-black text-slate-800">{totalPointsGiven}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Pontos Resgatados</p>
                <p className="text-xl font-black text-slate-800">{totalPointsRedeemed}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Clientes Cadastrados</p>
                <p className="text-xl font-black text-slate-800">{customers.length}</p>
              </div>
            </div>

            {/* Customer Activity Table */}
            <div className="flex-1 border border-slate-100 rounded-2xl overflow-hidden flex flex-col">
              <div className="bg-slate-50 p-3 border-b border-slate-100 flex justify-between items-center shrink-0">
                <h4 className="text-xs font-bold text-slate-600">Últimas Transações</h4>
              </div>
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-white sticky top-0 border-b border-slate-100 shadow-sm z-10">
                    <tr className="text-[10px] uppercase text-slate-400 font-bold">
                      <th className="px-4 py-3">Cliente</th>
                      <th className="px-4 py-3">Descrição</th>
                      <th className="px-4 py-3">Pontos</th>
                      <th className="px-4 py-3">Data/Hora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {transactions.map(tx => {
                      const customer = customers.find(c => c.id === tx.userId);
                      return (
                        <tr key={tx.id} className="hover:bg-pink-50/30 transition-colors">
                          <td className="px-4 py-3 font-medium text-slate-700">{customer?.name || 'Desconhecido'}</td>
                          <td className="px-4 py-3 text-slate-600">{tx.description}</td>
                          <td className={`px-4 py-3 font-bold ${tx.type === 'earn' ? 'text-green-500' : 'text-orange-500'}`}>
                            {tx.type === 'earn' ? `+${tx.pointsAmount}` : `-${tx.pointsAmount}`}
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{format(new Date(tx.createdAt), "dd/MM HH:mm")}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              
              {/* Action Bar Dashboard */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => openScan('redeem')}
                  className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-700 transition-all flex justify-center items-center gap-2"
                >
                  <QrCode size={16} /> Resgatar Pontos
                </button>
                <button 
                  onClick={() => openScan('earn')}
                  className="flex-1 py-3 bg-pink-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-pink-200 hover:bg-pink-600 transition-all flex justify-center items-center gap-2"
                >
                  <PlusCircle size={16} /> Adicionar Pontos (Venda)
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'clientes' && (
          <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-xl p-4 sm:p-6 flex flex-col overflow-hidden">
             <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-slate-700">Gestão de Clientes</h3>
                <button 
                  onClick={() => setIsCustomerModalOpen(true)}
                  className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-xl shadow-lg transition-colors text-sm flex items-center gap-2"
                >
                  <PlusCircle size={16} /> Cadastrar Cliente
                </button>
             </div>
             
             <div className="flex-1 border border-slate-100 rounded-2xl overflow-hidden flex flex-col">
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-white sticky top-0 border-b border-slate-100 shadow-sm z-10">
                    <tr className="text-[10px] uppercase text-slate-400 font-bold">
                      <th className="px-4 py-3">Nome</th>
                      <th className="px-4 py-3">Telefone</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">ID (UID)</th>
                      <th className="px-4 py-3">Pontos</th>
                      <th className="px-4 py-3">Cadastro</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {customers.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-700">{c.name}</td>
                        <td className="px-4 py-3 text-slate-600">{c.phone || '-'}</td>
                        <td className="px-4 py-3 text-slate-600">{c.email}</td>
                        <td className="px-4 py-3 text-slate-400 font-mono text-xs">{c.uid}</td>
                        <td className="px-4 py-3 font-bold text-pink-500">{c.points}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs">{format(new Date(c.createdAt), "dd/MM/yyyy")}</td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={() => handleDeleteCustomer(c.uid)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Apagar cliente"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
             </div>
          </div>
        )}

      </main>

      {/* Visual Footer Decor */}
      <div className="h-2 w-full flex shrink-0">
        <div className="h-full w-1/4 bg-pink-400"></div>
        <div className="h-full w-1/4 bg-orange-300"></div>
        <div className="h-full w-1/4 bg-blue-300"></div>
        <div className="h-full w-1/4 bg-green-300"></div>
      </div>

      {/* "Scan" / Transaction Modal */}
      {isTxModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-lg text-slate-800">
                {txModalType === 'earn' ? 'Adicionar Pontos' : 'Resgatar Pontos'}
              </h3>
              <button onClick={() => setIsTxModalOpen(false)} className="text-slate-400 hover:text-slate-600 bg-white p-1.5 rounded-full shadow-sm border border-slate-200">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleTransaction} className="p-6">
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Selecione o Cliente
                </label>
                <select 
                  required
                  value={selectedCustomerUid}
                  onChange={(e) => setSelectedCustomerUid(e.target.value)}
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 font-medium bg-white"
                >
                  <option value="" disabled>Escolha um cliente...</option>
                  {customers.map(c => (
                    <option key={c.uid} value={c.uid}>{c.name} ({c.points} pontos)</option>
                  ))}
                </select>
              </div>

              {txModalType === 'earn' ? (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Valor Total da Compra (R$)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-slate-400 font-medium">R$</span>
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="block w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 text-lg font-medium transition-shadow"
                      placeholder="0.00"
                    />
                  </div>
                  {amount && !isNaN(parseFloat(amount)) && (
                    <p className="mt-2 text-sm text-emerald-600 font-bold">
                      Pontos a creditar: {Math.floor(parseFloat(amount) / 10)} 
                      <span className="font-normal text-slate-500 ml-1"> (1 ponto a cada R$ 10)</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Quantidade de Pontos a Resgatar
                  </label>
                  <input
                    type="number"
                    step="1"
                    required
                    value={pointsToRedeem}
                    onChange={(e) => setPointsToRedeem(e.target.value)}
                    className="block w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 text-lg font-medium transition-shadow"
                    placeholder="Ex: 5"
                  />
                </div>
              )}

              <div className="flex gap-3 mt-8">
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(false)}
                  className="flex-1 bg-white border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-pink-600 text-white font-bold py-3 rounded-xl hover:bg-pink-700 transition-colors shadow-lg shadow-pink-600/30"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Registration Modal */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-lg text-slate-800">
                Cadastrar Novo Cliente
              </h3>
              <button onClick={() => setIsCustomerModalOpen(false)} className="text-slate-400 hover:text-slate-600 bg-white p-1.5 rounded-full shadow-sm border border-slate-200">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleCreateCustomer} className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 font-medium"
                  placeholder="Nome do cliente"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={newCustomerEmail}
                  onChange={(e) => setNewCustomerEmail(e.target.value)}
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 font-medium"
                  placeholder="email@exemplo.com"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Telefone (WhatsApp)
                </label>
                <input
                  type="tel"
                  required
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 font-medium"
                  placeholder="(00) 00000-0000"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="flex-1 bg-white border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl hover:bg-green-600 transition-colors shadow-lg shadow-green-500/30"
                >
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
