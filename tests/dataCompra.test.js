import test from 'node:test'
import assert from 'node:assert/strict'
import { comDatasDeCompra, datasParcela, hojeCompra } from '../src/utils/dataCompra.js'
import { toCanonicalRecord, toLocalRecord } from '../src/sync/localOutbox.js'

const cartao = { metodoPagamento: 'cartao', dataCompetencia: '2026-11-29', faturaRef: '2026-12' }
const primeira = { ...cartao, parcelamentoId: 'serie', parcelaAtual: 1, totalParcelas: 6 }
const terceira = { ...primeira, parcelaAtual: 3, dataCompetencia: '2027-01-29', faturaRef: '2027-02' }

test('compra única e recorrência usam o próprio dia, independentemente do vencimento e da baixa', () => {
  const pix = { metodoPagamento: 'pix' }
  const itens = comDatasDeCompra([{ ...cartao, dataPagamento: '2026-12-15' },
    { ...cartao, recorrente: true, dataCompetencia: '2026-12-29' }, pix])
  assert.deepEqual(itens.map(i => i.dataCompraExibida), ['2026-11-29','2026-12-29',undefined])
  assert.equal(hojeCompra(new Date('2026-12-01T01:00:00Z')), '2026-11-30')
})

test('histórico busca a primeira parcela mesmo fora do mês ou removida, sem alterar a origem', () => {
  const itens = comDatasDeCompra([terceira, { ...primeira, deletedAt: '2026-12-01' }])
  assert.equal(itens.length, 1)
  assert.equal(itens[0].dataCompraExibida, '2026-11-29')
  assert.equal(terceira.dataCompraExibida, undefined)
  assert.equal(comDatasDeCompra([terceira])[0].dataCompraExibida, '')
  assert.equal(comDatasDeCompra([terceira, primeira, primeira])[0].dataCompraExibida, '')
})

test('data original sobrevive à sincronização e ao fim de mês, inclusive ao cadastrar a partir da segunda', () => {
  const datas = datasParcela('2026-01-31', true, 2, 2)
  assert.deepEqual(datas, { dataCompra: '2026-01-31', dataCompetencia: '2026-02-28' })
  assert.deepEqual(datasParcela('2026-01-31', false, 2, 2), { dataCompetencia: '2026-01-31' })
  const payload = toCanonicalRecord({ ...primeira, parcelaAtual: 2, ...datas }, {})
  const local = toLocalRecord({payload, revision: 1}, {})
  assert.equal(comDatasDeCompra([local])[0].dataCompraExibida, '2026-01-31')
})
