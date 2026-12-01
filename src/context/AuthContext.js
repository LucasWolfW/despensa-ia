import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, updateProfile, sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { clearLocal, saveLastEmail } from '../services/localStore';

const AuthContext = createContext(null);

// Traduz os códigos do Firebase Auth para mensagens amigáveis.
export function authErrorMessage(e) {
  const map = {
    'auth/invalid-email': 'E-mail inválido.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/network-request-failed': 'Sem conexão com a internet.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco.',
  };
  return map[e?.code] || 'Não foi possível concluir. Tente novamente.';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // A sessão é restaurada automaticamente (persistência no AsyncStorage).
  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u);
    if (u?.email) saveLastEmail(u.email); // login ou cadastro
    setInitializing(false);
  }), []);

  const value = useMemo(() => ({
    user,
    initializing,
    login: (email, password) => signInWithEmailAndPassword(auth, email.trim(), password),
    register: async (name, email, password) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await setDoc(doc(db, 'users', cred.user.uid), {
        name: name.trim(),
        email: email.trim(),
        createdAt: new Date().toISOString(),
      });
      setUser({ ...cred.user, displayName: name.trim() });
    },
    resetPassword: (email) => sendPasswordResetEmail(auth, email.trim()),
    logout: async () => {
      const uid = auth.currentUser?.uid;
      await signOut(auth);
      if (uid) await clearLocal(uid); // não deixa dados no aparelho após sair
    },
  }), [user, initializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
