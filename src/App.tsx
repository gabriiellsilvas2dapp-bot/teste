/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './store';
import CustomerApp from './views/CustomerApp';
import AdminApp from './views/AdminApp';
import { auth, googleAuthProvider } from './lib/firebase';
import { signInWithPopup, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

function AuthGuard({ children, onLogin, user, title }: { children: React.ReactNode, onLogin: () => void, user: FirebaseUser | null, title: string }) {
  if (user === undefined) return <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center text-pink-500 font-bold">Carregando...</div>;
  if (!user) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex flex-col items-center justify-center p-6 font-sans text-slate-800">
        <div className="bg-white p-8 rounded-[40px] border-4 border-slate-100 shadow-2xl max-w-md w-full text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-2 flex">
            <div className="h-full w-1/4 bg-pink-400"></div>
            <div className="h-full w-1/4 bg-orange-300"></div>
            <div className="h-full w-1/4 bg-blue-300"></div>
            <div className="h-full w-1/4 bg-green-300"></div>
          </div>
          
          <div className="w-20 h-20 bg-gradient-to-br from-pink-400 to-orange-300 rounded-2xl flex items-center justify-center mx-auto mb-6 mt-4 shadow-lg shadow-orange-200/50">
            <span className="text-4xl text-white font-black">G</span>
          </div>
          <h1 className="text-2xl font-black mb-1 text-pink-500 tracking-tight">GelatoFlow</h1>
          <p className="text-slate-400 mb-8 font-medium text-sm">{title}</p>
          
          <button 
            onClick={onLogin}
            className="w-full border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <Router>
      <AppProvider>
        <Routes>
          <Route path="/" element={
            <AuthGuard user={user} onLogin={handleLogin} title="App do Cliente">
              <CustomerApp onLogout={() => auth.signOut()} />
            </AuthGuard>
          } />
          <Route path="/admin" element={
            <AuthGuard user={user} onLogin={handleLogin} title="Painel Administrativo">
              <AdminApp onLogout={() => auth.signOut()} />
            </AuthGuard>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppProvider>
    </Router>
  );
}


