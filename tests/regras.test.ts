/**
 * Testa `firestore.rules` contra o emulador local.
 *
 * Rodar: npm run test:rules
 *   → sobe o emulador, roda o vitest e derruba tudo de novo.
 *
 * Estes casos cobrem a única superfície que existe de verdade: o cliente lê `gifts` e
 * não escreve nada. Toda escrita do site passa por Server Actions com o Admin SDK, que
 * ignora as regras — então o que sobra para testar aqui é o que um convidado curioso
 * (ou um script com as credenciais públicas do app) consegue fazer sozinho no navegador.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from "vitest";

const PROJETO = "demo-bia-jao";
const EMULADOR = { host: "127.0.0.1", port: 8080 };
const PRESENTE = "air-fryer";
const CONVIDADO = "convidado-abc";
const COLECAO_DESCONHECIDA = "colecao-nao-prevista";

let ambiente: RulesTestEnvironment;

/** `reserva` sempre existe com a mesma forma; ver lib/types.ts. */
const reservaLivre = { liberado: true, guestId: "", nome: "", ts: 0 };

/**
 * `emulators:exec` anuncia o Firestore como pronto um instante antes de ele de fato
 * atender: o primeiro request é aceito e fechado no meio ("other side closed"). Em vez
 * de torcer, ou de dormir um tempo fixo que seria lento quando não precisa, esperamos
 * uma resposta HTTP — qualquer resposta serve, o que importa é estar atendendo.
 */
async function esperarEmulador(tentativas = 40): Promise<void> {
  for (let tentativa = 1; tentativa <= tentativas; tentativa += 1) {
    try {
      await fetch(`http://${EMULADOR.host}:${EMULADOR.port}/`);
      return;
    } catch {
      await new Promise((resolver) => setTimeout(resolver, 250));
    }
  }
  throw new Error(
    `O emulador do Firestore não respondeu em ${EMULADOR.host}:${EMULADOR.port}. ` +
      "Rode `npm run test:rules`, que sobe o emulador junto, ou `npm run emulators` noutra aba.",
  );
}

beforeAll(async () => {
  await esperarEmulador();
  ambiente = await initializeTestEnvironment({
    projectId: PROJETO,
    firestore: {
      rules: readFileSync(resolve("firestore.rules"), "utf8"),
      host: EMULADOR.host,
      port: EMULADOR.port,
    },
  });
});

beforeEach(async () => {
  // Semeia com as regras DESLIGADAS: é a única forma de criar os dados que os testes
  // de leitura precisam, já que as regras negam exatamente essas escritas.
  await ambiente.withSecurityRulesDisabled(async (contexto) => {
    const db = contexto.firestore();
    await setDoc(doc(db, "gifts", PRESENTE), {
      nome: "Air fryer",
      descricao: "Sem marca definida",
      ordem: 10,
      ativo: true,
      reserva: reservaLivre,
    });
    await setDoc(doc(db, "guests", CONVIDADO), {
      nome: "Bia",
      whatsapp: "86999912345",
      vinculo: "noiva",
      criadoEm: 0,
      atualizadoEm: 0,
    });
    await setDoc(doc(db, COLECAO_DESCONHECIDA, "x"), { qualquer: 1 });
  });
});

afterEach(async () => {
  await ambiente.clearFirestore();
});

afterAll(async () => {
  // Se o `beforeAll` falhou, `ambiente` nunca existiu; quebrar de novo aqui só
  // esconderia o erro de verdade atrás de um "cannot read properties of undefined".
  if (ambiente) await ambiente.cleanup();
});

/** Cada contexto só entrega a instância uma vez; por isso o helper, não uma variável só. */
function anonimo() {
  return ambiente.unauthenticatedContext().firestore();
}

function autenticado() {
  return ambiente.authenticatedContext("uid-qualquer").firestore();
}

describe("gifts — leitura pública, escrita sempre negada", () => {
  it("anônimo lê um presente", async () => {
    const db = anonimo();
    await assertSucceeds(getDoc(doc(db, "gifts", PRESENTE)));
  });

  it("anônimo lista os presentes (o que o onSnapshot usa)", async () => {
    const db = anonimo();
    await assertSucceeds(getDocs(collection(db, "gifts")));
  });

  it("anônimo NÃO cria presente", async () => {
    const db = anonimo();
    await assertFails(setDoc(doc(db, "gifts", "presente-inventado"), { nome: "Inventado" }));
  });

  it("anônimo NÃO altera presente", async () => {
    const db = anonimo();
    await assertFails(updateDoc(doc(db, "gifts", PRESENTE), { nome: "Outro nome" }));
  });

  it("anônimo NÃO apaga presente", async () => {
    const db = anonimo();
    await assertFails(deleteDoc(doc(db, "gifts", PRESENTE)));
  });

  it("anônimo NÃO toma a reserva de outro convidado", async () => {
    // O vetor real de abuso: sobrescrever `reserva.guestId` direto do navegador,
    // passando por cima de quem já reservou.
    const db = anonimo();
    await assertFails(
      updateDoc(doc(db, "gifts", PRESENTE), {
        reserva: { liberado: false, guestId: "invasor", nome: "Invasor", ts: 1 },
      }),
    );
  });

  it("mesmo com sessão, escrita em gifts é negada", async () => {
    const db = autenticado();
    await assertFails(updateDoc(doc(db, "gifts", PRESENTE), { ordem: 99 }));
  });
});

describe("guests — dado pessoal: ninguém enxerga", () => {
  it("anônimo NÃO lê a ficha de um convidado", async () => {
    const db = anonimo();
    await assertFails(getDoc(doc(db, "guests", CONVIDADO)));
  });

  it("anônimo NÃO lista convidados", async () => {
    const db = anonimo();
    await assertFails(getDocs(collection(db, "guests")));
  });

  it("anônimo NÃO escreve em guests", async () => {
    const db = anonimo();
    await assertFails(
      setDoc(doc(db, "guests", "convidado-intruso"), { nome: "Intruso", whatsapp: "86999999999" }),
    );
  });

  it("nem com sessão autenticada dá para ler guests", async () => {
    const db = autenticado();
    await assertFails(getDoc(doc(db, "guests", CONVIDADO)));
  });

  it("nem com sessão autenticada dá para escrever em guests", async () => {
    const db = autenticado();
    await assertFails(updateDoc(doc(db, "guests", CONVIDADO), { nome: "Alterado" }));
  });
});

describe("qualquer outra coleção nasce fechada", () => {
  it("anônimo NÃO lê", async () => {
    const db = anonimo();
    await assertFails(getDoc(doc(db, COLECAO_DESCONHECIDA, "x")));
  });

  it("anônimo NÃO escreve", async () => {
    const db = anonimo();
    await assertFails(setDoc(doc(db, COLECAO_DESCONHECIDA, "y"), { qualquer: 2 }));
  });
});
