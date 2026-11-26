import type { Decorator, Preview } from '@storybook/react-vite'
import '../src/design-system/tokens.css'
import '../src/design-system/global.css'

const withTheme: Decorator = (Story, { globals }) => {
  document.documentElement.dataset.theme = globals['theme'] === 'dark' ? 'dark' : 'light'
  return <Story />
}

const preview: Preview = {
  decorators: [withTheme],
  initialGlobals: { theme: 'light' },
  globalTypes: {
    theme: {
      description: 'Tema del Design System',
      toolbar: {
        title: 'Tema',
        icon: 'circlehollow',
        items: [
          { value: 'light', title: 'Claro (Cielo)' },
          { value: 'dark', title: 'Oscuro (Pista nocturna)' },
        ],
        dynamicTitle: true,
      },
    },
  },
}

export default preview
