import { describe, expect, it } from 'vitest'

import { failure, reply } from './tools'

describe('výsledky nástrojov', () => {
  it('chyba má isError (klient ju nevezme ako úspech)', () => {
    expect(failure('zlá cesta')).toEqual({
      content: [{ type: 'text', text: 'Chyba: zlá cesta' }],
      isError: true,
    })
    expect(reply('ok')).not.toHaveProperty('isError')
  })
})
