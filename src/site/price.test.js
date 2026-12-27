// node --test src/site/price.test.js
import test from 'node:test'
import assert from 'node:assert/strict'
import { PLANS, monthly } from './price.js'

const [clinic, plus, hospital, reception] = PLANS
const cost = (plan, chosen = [], minutes = 0, doctors = 1) => monthly({ plan, chosen, minutes, doctors })

test('monthly price', () => {
  assert.equal(cost(clinic, [], 300), 1500) // talk time only counts with the receptionist
  assert.equal(cost(clinic, ['calls'], 300), 1500 + 3500 + 1500)
  assert.equal(cost(reception, ['calls'], 100), 3500 + 500) // already in the plan, so not charged twice
  assert.equal(cost(plus, ['lab', 'pharmacy']), 2499)
  assert.equal(cost(hospital, ['ipd', 'scribe'], 0, 3), 5999 + 3000)
  assert.equal(cost(reception, ['lab', 'scribe', 'chat']), 3500 + 999) // the EMR's add-ons are not sold without the EMR
})
