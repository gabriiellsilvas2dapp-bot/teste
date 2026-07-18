import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Customer, Transaction, Promotion } from './types';

interface AppState {
  customer: Customer;
  transactions: Transaction[];
  promotions: Promotion[];
  addTransaction: (transaction: Omit<Transaction, 'id' | 'date'>) => void;
}

const mockCustomer: Customer = {
  id: 'CUST-001',
  name: 'Ana Souza',
  email: 'ana.souza@email.com',
  balance: 15.50,
  avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=Ana',
};

const mockTransactions: Transaction[] = [
  {
    id: 'TX-1',
    customerId: 'CUST-001',
    type: 'earn',
    purchaseAmount: 45.00,
    cashbackAmount: 4.50,
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    description: 'Compra na loja Centro',
  },
  {
    id: 'TX-2',
    customerId: 'CUST-001',
    type: 'earn',
    purchaseAmount: 110.00,
    cashbackAmount: 11.00,
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    description: 'Compra na loja Shopping',
  },
];

const mockPromotions: Promotion[] = [
  {
    id: 'PROMO-1',
    title: 'Dobro de Cashback',
    description: 'Nesta sexta-feira, ganhe 20% de cashback em qualquer sundae.',
    validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(),
    image: '🍦',
  },
  {
    id: 'PROMO-2',
    title: 'Sabor do Mês',
    description: 'Experimente o novo sabor Pistache com Framboesa e ganhe R$ 2 extra de saldo.',
    validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 15).toISOString(),
    image: '🍧',
  },
];

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer>(mockCustomer);
  const [transactions, setTransactions] = useState<Transaction[]>(mockTransactions);
  const [promotions] = useState<Promotion[]>(mockPromotions);

  const addTransaction = (tx: Omit<Transaction, 'id' | 'date'>) => {
    const newTx: Transaction = {
      ...tx,
      id: `TX-${Math.random().toString(36).substr(2, 9)}`,
      date: new Date().toISOString(),
    };
    
    setTransactions(prev => [newTx, ...prev]);
    
    setCustomer(prev => ({
      ...prev,
      balance: tx.type === 'earn' 
        ? prev.balance + tx.cashbackAmount 
        : prev.balance - tx.cashbackAmount
    }));
  };

  return (
    <AppContext.Provider value={{ customer, transactions, promotions, addTransaction }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
