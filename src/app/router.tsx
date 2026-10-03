import { Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import RootLayout from '@/layouts/RootLayout/RootLayout'
import About from '@/pages/About/About'
import Courses from '@/pages/Courses/Courses'
import Home from '@/pages/Home/Home'
import Login from '@/pages/Login/Login'
import NotFound from '@/pages/NotFound/NotFound'
import CourseDetail from './CourseDetailLazy'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'about', element: <About /> },
      { path: 'cursos', element: <Courses /> },
      {
        path: 'cursos/:slug',
        element: (
          <Suspense fallback={<p>Cargando curso…</p>}>
            <CourseDetail />
          </Suspense>
        ),
      },
      { path: 'login', element: <Login /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])