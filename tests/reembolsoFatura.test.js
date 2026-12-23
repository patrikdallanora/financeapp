import test from 'node:test'
import assert from 'node:assert/strict'
import { calcularAlertas } from '../lib/alertasFinanceiros.js'
import { itensParaPagamento } from '../lib/reembolso.js'
import { cloudFinancialData } from '../lib/cloudServer.js'

const categorias = [{ uuid: 'r', nome: ' Reembolsos ' }]
const cartoes = [{ uuid: 'c', diaVencimento: 12 }]
const base = { tipo: 'despesa', metodoPagamento: 'cartao', cartaoUuid: 'c',
  faturaRef: '2026-12', status: 'pendente', faturaValorPago: 10000 }
const lancamentos = [{ ...base, valor: 10000 }, { ...base, valor: 2500, categoriaUuid: 'r' }]

test('leitura do cron exclui reembolso e preserva saldo parcial em centavos', async () => {
  const tables = { categorias, cartoes, lancamentos }
  const database = { from() {
    let table
    return {
      select() { return this },
      eq(key, value) { if (key === 'table_name') table = value; return this },
      order() { return this },
      range() { return { data: tables[table].map(payload => ({ payload })) } }
    }
  } }
  const dados = await cloudFinancialData(database, 'home')
  const alerta = () => calcularAlertas(dados, '2026-12-22')
  assert.equal(alerta().deveNotificar, false)
  dados.lancamentos[0].faturaValorPago = 98.99
  dados.lancamentos[1].faturaFechada = true
  assert.match(alerta().corpo, /1,01/)
  dados.categorias = []
  dados.lancamentos[1].faturaFechada = false
  assert.match(alerta().corpo, /25,00/)
})

test('pagamento comum e reembolso separado só alteram o próprio grupo', () => {
  const itens = [...lancamentos, { ...base, deletedAt: '2026-12-01' },
    { ...base, cartaoUuid: 'outro' }, { ...base, faturaRef: '2027-01' }]
  for (const item of lancamentos) {
    assert.deepEqual(itensParaPagamento(itens, { ...base, itens: [item] }, categorias), [item])
  }
})
