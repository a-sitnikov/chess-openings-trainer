import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import { Router } from 'wouter'
import { useGithubHashLocation } from 'src/utils/nav/githubHash'
import '@mantine/core/styles.css'
import './index.css'
import App from './App.tsx'
import { theme } from './theme'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="dark">
      <Router
        hook={import.meta.env.PROD ? useGithubHashLocation : undefined}
        base={import.meta.env.PROD ? '' : import.meta.env.BASE_URL.replace(/\/$/, '')}
      >
        <App />
      </Router>
    </MantineProvider>
  </StrictMode>,
)
