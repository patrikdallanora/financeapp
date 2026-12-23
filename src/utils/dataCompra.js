import { normalizarDataCivil } from './datas.js'
import { somarMeses } from './parcelamento.js'

export function hojeCompra(agora = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora)
}

export function datasParcela(data, cartao, parcela, inicial) {
  if (!cartao) return { dataCompetencia: somarMeses(data, parcela - inicial) }
  return { dataCompra: data, dataCompetencia: somarMeses(data, parcela - 1) }
}

// Indexar antes dos filtros de mês e exclusão. A primeira parcela pode
// estar em outra fatura ou já ter sido removida do extrato.
export function comDatasDeCompra(todos) {
  const primeiras = new Map()
  for (const item of todos) {
    const id = item.parcelamentoId
    if (!id || Number(item.parcelaAtual) !== 1) continue
    primeiras.set(id, primeiras.has(id) ? '' : normalizarDataCivil(item.dataCompetencia))
  }
  return todos.filter(item => !item.deletedAt).map(item => {
    if (item.metodoPagamento !== 'cartao') return item
    const parcelado = Number(item.totalParcelas) > 1 || Number(item.parcelaAtual) > 1
    const origem = parcelado && Number(item.parcelaAtual) !== 1
      ? primeiras.get(item.parcelamentoId) : item.dataCompetencia
    const data = normalizarDataCivil(item.dataCompra || origem)
    return { ...item, dataCompraExibida: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : '' }
  })
}
