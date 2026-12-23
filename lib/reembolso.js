import { resolveEntity } from './resolveEntity.js'

export function categoriaEhReembolso(categoria) {
  const nome = String(categoria?.nome || '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
  return !categoria?.deletedAt && (nome === 'reembolso' || nome === 'reembolsos')
}

export function ehReembolso(item, categorias) {
  return categoriaEhReembolso(resolveEntity(categorias, item, 'categoria'))
}

// O extrato permite abrir reembolsos separadamente pelo filtro de categoria.
export function itensParaPagamento(itens, fatura, categorias) {
  const reembolso = ehReembolso(fatura.itens[0], categorias)
  return itens.filter(item => {
    if (item.deletedAt || item.metodoPagamento !== 'cartao') return false
    const mesmoCartao = item.cartaoUuid && fatura.cartaoUuid
      ? item.cartaoUuid === fatura.cartaoUuid
      : Boolean(item.cartaoId && fatura.cartaoId) && Number(item.cartaoId) === Number(fatura.cartaoId)
    return mesmoCartao && String(item.faturaRef).slice(0, 7) === String(fatura.faturaRef).slice(0, 7)
      && ehReembolso(item, categorias) === reembolso
  })
}
