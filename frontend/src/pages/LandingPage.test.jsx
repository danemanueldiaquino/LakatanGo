import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from '../App.jsx'

afterEach(cleanup)

describe('landing page', () => {
  it('renders at the root route with working page and section links', () => {
    const previousTitle = document.title
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(document.title).toBe(
      'LakatanGo – Fresh Lakatan, graded by size and quality',
    )
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Fresh Lakatan, graded by size and quality.',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('img', {
        name: 'Three Lakatan sizes: Grade A extra large, Grade B large, Grade C medium',
      }),
    ).toBeTruthy()

    expect(screen.getByRole('link', { name: 'Log in' }).getAttribute('href')).toBe(
      '/login',
    )
    expect(screen.getByRole('link', { name: 'Sign up' }).getAttribute('href')).toBe(
      '/signup',
    )
    expect(
      screen.getByRole('link', { name: 'Start ordering' }).getAttribute('href'),
    ).toBe('/signup')
    expect(
      screen.getByRole('link', { name: 'Create buyer account' }).getAttribute('href'),
    ).toBe('/signup')
    expect(
      screen.getByRole('link', { name: 'Admin sign in' }).getAttribute('href'),
    ).toBe('/admin/login')

    expect(screen.getByRole('link', { name: 'Sizes' }).getAttribute('href')).toBe(
      '#sizes',
    )
    expect(
      screen.getByRole('link', { name: 'How it works' }).getAttribute('href'),
    ).toBe('#how')
    expect(screen.getByRole('link', { name: 'Vendors' }).getAttribute('href')).toBe(
      '#vendors',
    )
    expect(
      screen.getByRole('link', { name: 'See how it works' }).getAttribute('href'),
    ).toBe('#how')

    unmount()
    expect(document.title).toBe(previousTitle)
  })
})
