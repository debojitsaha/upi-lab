import { describe, expect, it } from 'vitest'

import { numbers, repr, sameValue, ungrounded } from '@/lib/check'

describe('numbers', () => {
  it('reads commas and decimals', () => {
    expect(numbers('You spent ₹10,386 and ₹1,00,563.50 over 27 orders')).toEqual([10386, 100563.5, 27])
  })

  it('finds nothing in plain words', () => {
    expect(numbers('no amounts here')).toEqual([])
  })
})

describe('ungrounded', () => {
  const mQuestion = 'How many payments over ₹2,000 did I make in November 2026?'

  it('ignores numbers from the question', () => {
    expect(ungrounded('In November 2026 you made 7 payments over ₹2,000.', mQuestion, [[7]])).toEqual([])
  })

  it('flags numbers missing from the result', () => {
    expect(ungrounded('You made 7 payments over ₹2,000, the largest ₹2,500.', mQuestion, [[7]])).toEqual([2500])
  })

  it('drops signs and allows a tolerance of 1', () => {
    expect(ungrounded('Your net was ₹3,000.50 less.', 'What is my net?', [[-3001]])).toEqual([])
    expect(ungrounded('Your net was ₹3,002.50 less.', 'What is my net?', [[-3001]])).toEqual([3002.5])
  })

  it('ignores text cells', () => {
    expect(ungrounded('Swiggy got 12 orders', 'Who got most?', [['Swiggy', null]])).toEqual([12])
  })
})

describe('sameValue', () => {
  it('compares numbers within the tolerance', () => {
    expect(sameValue(10386, 10386.9)).toBe(true)
    expect(sameValue(10386, 10388)).toBe(false)
    expect(sameValue(null, 10386)).toBe(false)
  })

  it('compares names without case or padding', () => {
    expect(sameValue(' makemytrip ', 'MakeMyTrip')).toBe(true)
    expect(sameValue('10386', 10386)).toBe(false)
  })
})

describe('repr', () => {
  it('formats cells the way Python does', () => {
    expect(repr(null)).toBe('None')
    expect(repr(10821)).toBe('10821')
    expect(repr('Swiggy')).toBe("'Swiggy'")
    expect(repr("WHERE direction = 'debit'")).toBe(`"WHERE direction = 'debit'"`)
  })
})
