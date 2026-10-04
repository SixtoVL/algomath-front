import { createBrowserRouter } from 'react-router'
import { RequireAdmin, RequireAnon, RequireAuth } from './guards'
import AdminLayout from '@/layouts/AdminLayout/AdminLayout'
import RootLayout from '@/layouts/RootLayout/RootLayout'
import About from '@/pages/About/About'
import CourseDetail from '@/pages/CourseDetail/CourseDetail'
import Courses from '@/pages/Courses/Courses'
import Home from '@/pages/Home/Home'
import Login from '@/pages/Login/Login'
import NotFound from '@/pages/NotFound/NotFound'
import Profile from '@/pages/Profile/Profile'
import CourseEditor from '@/pages/Admin/CourseEditor/CourseEditor'
import CourseList from '@/pages/Admin/CourseList/CourseList'
import Dashboard from '@/pages/Admin/Dashboard/Dashboard'
import Files from '@/pages/Admin/Files/Files'
import Subjects from '@/pages/Admin/Subjects/Subjects'
import Users from '@/pages/Admin/Users/Users'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: 'cursos', element: <Courses /> },
      { path: 'cursos/:slug', element: <CourseDetail /> },
      { path: 'login', element: <Login /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    element: <RequireAnon />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { index: true, element: <Home /> },
          { path: 'about', element: <About /> },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RootLayout />,
        children: [{ path: 'perfil', element: <Profile /> }],
      },
    ],
  },
  {
    element: <RequireAdmin />,
    children: [
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'cursos', element: <CourseList /> },
          { path: 'cursos/nuevo', element: <CourseEditor /> },
          { path: 'cursos/:slug', element: <CourseEditor /> },
          { path: 'materias', element: <Subjects /> },
          { path: 'imagenes', element: <Files /> },
          { path: 'usuarios', element: <Users /> },
        ],
      },
    ],
  },
])