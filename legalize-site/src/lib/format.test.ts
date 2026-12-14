import assert from 'node:assert/strict'
import { test } from 'node:test'
import { brl, isValidPhone, maskPhone, parseMoney, propertyFacts, whatsappUrl } from './format.ts'

test('preço em reais, ou sob consulta quando não informado', () => {
  assert.match(brl(250000), /R\$\s?250\.000/)
  assert.equal(brl(null), 'Preço sob consulta')
  assert.equal(brl(0), 'Preço sob consulta')
})

test('telefone: aceita celular e fixo com DDD, com ou sem 55', () => {
  assert.equal(isValidPhone('(84) 99645-5032'), true)
  assert.equal(isValidPhone('5584996455032'), true)
  assert.equal(isValidPhone('8432221111'), true)
  assert.equal(isValidPhone('99645-5032'), false)
})

test('máscara de telefone enquanto digita', () => {
  assert.equal(maskPhone('84996455032'), '(84) 99645-5032')
  assert.equal(maskPhone('8432'), '(84) 32')
})

test('link do WhatsApp com mensagem pronta', () => {
  assert.equal(whatsappUrl('+55 (84) 99645-5032', 'Olá!'), 'https://wa.me/5584996455032?text=Ol%C3%A1!')
})

test('valor digitado no formulário', () => {
  assert.equal(parseMoney('250.000,50'), 250000.5)
  assert.equal(parseMoney(''), null)
  assert.equal(parseMoney('abc'), null)
})

test('características só do que foi preenchido', () => {
  assert.deepEqual(propertyFacts({ bedrooms: 1, bathrooms: 2, parking: 0, built_area: 72.5 }), ['1 quarto', '2 banheiros', '72,5 m²'])
})
