import { render, screen } from '@testing-library/react'
import PlaneLoader from './PlaneLoader'

describe('PlaneLoader', () => {
  it('announces the default label as status', () => {
    render(<PlaneLoader />)
    expect(screen.getByRole('status')).toHaveTextContent('Buscando en todos los proveedores…')
  })

  it('accepts a custom label', () => {
    render(<PlaneLoader label="Cargando" />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
  })
})
