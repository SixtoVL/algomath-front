import { createBrowserRouter } from 'react-router'
import RootLayout from '@/layouts/RootLayout/RootLayout'
import About from '@/pages/About/About'
import Home from '@/pages/Home/Home'
import NotFound from '@/pages/NotFound/NotFound'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'about', element: <About /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])