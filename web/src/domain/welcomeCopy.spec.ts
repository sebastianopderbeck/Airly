import { WELCOME_LEAD, WELCOME_STEPS, WELCOME_TITLE } from './welcomeCopy'

describe('welcomeCopy', () => {
  it('has the exact title and lead', () => {
    expect(WELCOME_TITLE).toBe('¿A dónde querés volar?')
    expect(WELCOME_LEAD).toBe('Elegí un destino y te mostramos el día más barato de todo el mes.')
  })

  it('lists the three steps in order', () => {
    expect(WELCOME_STEPS.map(({ label }) => label)).toEqual(['Destino', 'Mirá el mes', 'Elegí el día'])
  })
})
