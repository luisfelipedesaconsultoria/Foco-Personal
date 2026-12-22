import pacote from "./demoContabilidade.json";

// Contabilidade no modo demonstração: as contas já vêm prontas (o mesmo cálculo do servidor, gerado por scripts/gerar-demo-contabilidade.cjs)
// e a renda dos últimos 12 meses é montada em relação a hoje, para o gráfico nunca ficar com meses antigos.
const MESES_DEMO = [0, 0, 0, 5000, 5400, 5800, 6000, 6200, 6400, 6600, 6600, 3200];

export function demoContabilidade() {
  const agora = new Date();
  const porMes = MESES_DEMO.map((total, i) => {
    const d = new Date(agora.getFullYear(), agora.getMonth() - (11 - i), 1);
    return { mes: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, total };
  });
  return { success: true, ...pacote, rendaReal: { porMes, mesesComRenda: 8, ultimos11Meses: 48000, mediaMensal: 6000 } };
}
