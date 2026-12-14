import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeQuery, matches, normalize, slugCity, toParams } from './search.ts'

const casa = { city: 'São Gonçalo do Amarante', neighborhood: 'Golandim', price: 180000 }

test('compara sem acento e sem maiúscula', () => {
  assert.equal(normalize(' São Gonçalo '), 'sao goncalo')
  assert.equal(slugCity('Macaíba'), 'macaiba')
})

test('filtra por cidade, bairro e faixa', () => {
  assert.equal(matches(casa, { cidade: 'sao-goncalo-do-amarante', bairro: '', preco: '' }), true)
  assert.equal(matches(casa, { cidade: 'macaiba', bairro: '', preco: '' }), false)
  assert.equal(matches(casa, { cidade: '', bairro: 'golan', preco: '' }), true)
  assert.equal(matches(casa, { cidade: '', bairro: '', preco: '150-250' }), true)
  assert.equal(matches(casa, { cidade: '', bairro: '', preco: 'ate-150' }), false)
})

test('imóvel sem preço aparece em qualquer faixa', () => {
  assert.equal(matches({ ...casa, price: null }, { cidade: '', bairro: '', preco: 'acima-400' }), true)
})

test('endereço da busca e frase do pedido', () => {
  assert.equal(toParams({ cidade: 'extremoz', bairro: ' ', preco: '' }), '?cidade=extremoz')
  assert.equal(
    describeQuery({ cidade: 'extremoz', bairro: 'Centro', preco: 'ate-150' }, 'Extremoz'),
    'Procuro um imóvel no bairro Centro, em Extremoz, na faixa até R$ 150 mil.',
  )
})
