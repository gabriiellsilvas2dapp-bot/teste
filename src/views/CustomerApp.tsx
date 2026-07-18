import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import { CreditCard, History, QrCode, Ticket, X } from 'lucide-react';
import { auth } from '../lib/firebase';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Transaction {
  id: number;
  userId: number;
  type: 'earn' | 'redeem';
  purchaseAmount: number | null;
  pointsAmount: number;
  description: string;
  createdAt: string;
}

export default function CustomerApp({ onLogout }: { onLogout: () => void }) {
  const [customer, setCustomer] = useState<any>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch('/api/customer', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        
        if (data.customer) setCustomer(data.customer);
        if (data.transactions) setTransactions(data.transactions);
        if (data.promotions) setPromotions(data.promotions);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerData();
  }, []);

  if (loading) return <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center font-bold text-pink-500">Carregando seus dados...</div>;
  if (!customer) return <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center font-bold text-red-500">Erro ao carregar dados.</div>;

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex justify-center items-center text-slate-800 font-sans p-0 sm:p-6">
      <div className="w-full max-w-[360px] bg-white sm:rounded-[40px] sm:border-[8px] sm:border-slate-800 shadow-2xl relative overflow-hidden flex flex-col h-screen sm:h-[750px]">
        
        {/* Header */}
        <div className="bg-pink-500 pt-12 pb-8 px-6 text-white rounded-b-[32px] relative z-10 text-center">
          <button onClick={onLogout} className="absolute top-6 right-6 text-pink-100 hover:text-white transition-colors">
            <X size={20} />
          </button>
          <div className="flex flex-col items-center gap-2 mb-2">
            <div className="w-12 h-12 rounded-full border-2 border-white/50 bg-pink-300 mb-1 flex items-center justify-center text-xl font-bold">
              {customer.name?.charAt(0).toUpperCase()}
            </div>
            <p className="text-xs opacity-80 mb-1">Olá, {customer.name}!</p>
          </div>
          
          <h1 className="text-4xl font-black mb-1 flex items-baseline justify-center gap-2">
            {customer.points} <span className="text-lg font-bold">Pts</span>
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-widest text-pink-100">Saldo Disponível</p>
        </div>

        {/* QR Code Action (overlapping) */}
        <div className="px-6 -mt-6 relative z-20">
          <button 
            onClick={() => setShowQR(true)}
            className="w-full bg-white p-4 rounded-2xl shadow-lg border border-pink-50 flex flex-col items-center group hover:bg-pink-50 transition-colors"
          >
            <div className="w-16 h-16 bg-slate-50 rounded-xl flex items-center justify-center mb-2 group-hover:scale-105 transition-transform text-pink-500">
               <QrCode size={32} strokeWidth={1.5} />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide group-hover:text-pink-500">Usar no Balcão</p>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 pb-24">
          
          {/* History */}
          <div className="mb-6">
            <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
              <History className="text-pink-500" size={18} />
              Últimas Atividades
            </h2>
            <div className="space-y-2">
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4 bg-slate-50 rounded-xl border border-slate-100">Nenhuma atividade registrada.</p>
              ) : (
                transactions.slice(0, 10).map(tx => (
                  <div key={tx.id} className="flex justify-between items-center bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tx.type === 'earn' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                        {tx.type === 'earn' ? <CreditCard size={14} /> : <Ticket size={14} />}
                      </div>
                      <div>
                        <p className="font-bold text-xs text-slate-700">{tx.description}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{format(new Date(tx.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
                      </div>
                    </div>
                    <div className={`font-black text-xs ${tx.type === 'earn' ? 'text-green-500' : 'text-orange-500'}`}>
                      {tx.type === 'earn' ? '+' : '-'}{tx.pointsAmount} Pts
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* QR Code Modal Overlay */}
        {showQR && (
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-in fade-in duration-200">
            <div className="bg-white p-6 rounded-3xl w-full flex flex-col items-center shadow-2xl scale-in-95 border-2 border-white">
              <button 
                onClick={() => setShowQR(false)}
                className="self-end p-1 text-slate-400 hover:text-slate-600 transition-colors mb-2"
              >
                <X size={20} />
              </button>
              
              <h3 className="font-black text-xl mb-1 text-slate-800 text-center">Seu Código</h3>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wide text-center mb-6">
                Mostre no balcão
              </p>
              
              <div className="bg-white p-4 rounded-2xl shadow-inner border border-slate-100 mb-6 w-full flex justify-center">
                <QRCode value={customer.uid} size={180} fgColor="#334155" />
              </div>
              
              <p className="font-mono bg-slate-50 text-slate-500 border border-slate-200 px-4 py-2 rounded-lg font-bold tracking-widest text-sm text-center break-all">
                {customer.uid}
              </p>
            </div>
          </div>
        )}
      </div>
      
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
