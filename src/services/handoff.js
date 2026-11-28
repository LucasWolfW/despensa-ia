// src/services/handoff.js
//
// No Expo Router, os parâmetros de rota viram texto na URL
// ("/revisao?chave=..."). Isso serve para um id, mas não para a foto em
// base64 (centenas de KB) nem para um plano inteiro. Esses objetos ficam
// guardados aqui, em memória, e a rota recebe só a chave.
//
// Se o app for fechado, a memória some e a tela de destino mostra o estado
// "não encontrado": é um dado de passagem, não de persistência.
const guardados = new Map();

export function guardar(objeto) {
  const chave = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  guardados.set(chave, objeto);
  return chave;
}

export function pegar(chave) {
  return chave ? guardados.get(String(chave)) : undefined;
}
