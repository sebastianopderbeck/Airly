export interface WelcomeStep {
  id: string
  label: string
}

export const WELCOME_TITLE = '¿A dónde querés volar?'

export const WELCOME_LEAD = 'Elegí un destino y te mostramos el día más barato de todo el mes.'

export const WELCOME_STEPS: ReadonlyArray<WelcomeStep> = [
  { id: 'destination', label: 'Destino' },
  { id: 'month', label: 'Mirá el mes' },
  { id: 'day', label: 'Elegí el día' },
]
