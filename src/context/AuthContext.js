import React, { createContext, useContext } from 'react';

// ETAPA 2: autenticação ainda NÃO implementada (prevista para a Etapa 3).
// Um usuário local fixo permite navegar por todas as telas.
const AuthContext = createContext(null);
const LOCAL_USER = { uid: 'local', displayName: 'Usuário local', email: 'etapa2@local' };

export function AuthProvider({ children }) {
  const value = { user: LOCAL_USER, initializing: false, logout: async () => {} };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const authErrorMessage = () => '';
export const useAuth = () => useContext(AuthContext);
