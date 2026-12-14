import { normalizarDataCivil } from './datas.js'
import { somarMeses } from './parcelamento.js'

function indiceMes(data) {
  const [ano, mes] = data.split('-').map(Number)
  return ano * 12 + mes
}

export function datasEdicaoSerie(item, origem, campos, escopo) {
  const cartao = campos.metodoPagamento === 'cartao'
  if (escopo === 'este' || (!origem.parcelamentoId && !origem.recorrenciaId)) {
    return { dataCompetencia: campos.dataCompetencia, faturaRef: cartao ? campos.faturaRef : null }
  }

  const dataItem = normalizarDataCivil(item.dataCompetencia)
  const dataOrigem = normalizarDataCivil(origem.dataCompetencia)
  const dia = campos.dataCompetencia.slice(8, 10)
  const dataCompetencia = dataItem && dia !== dataOrigem.slice(8, 10)
    ? somarMeses(dataItem.slice(0, 8) + dia, 0)
    : item.dataCompetencia

  let faturaRef = null
  if (cartao) {
    if (item.faturaRef && origem.faturaRef) {
      const deslocamento = indiceMes(campos.faturaRef) - indiceMes(origem.faturaRef)
      faturaRef = somarMeses(item.faturaRef + '-01', deslocamento).slice(0, 7)
    } else {
      const intervalo = dataItem && dataOrigem
        ? indiceMes(dataItem) - indiceMes(dataOrigem)
        : Number(item.parcelaAtual || 0) - Number(origem.parcelaAtual || 0)
      faturaRef = somarMeses(campos.faturaRef + '-01', intervalo).slice(0, 7)
    }
  }
  return { dataCompetencia, faturaRef }
}
