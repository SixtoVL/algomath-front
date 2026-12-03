import { createBrowserRouter } from 'react-router'
import { RequireAdmin, RequireAuth, RequireNotebooks } from './guards'
import AdminLayout from '@/layouts/AdminLayout/AdminLayout'
import RootLayout from '@/layouts/RootLayout/RootLayout'
import About from '@/pages/About/About'
import ChangePassword from '@/pages/ChangePassword/ChangePassword'
import CourseDetail from '@/pages/CourseDetail/CourseDetail'
import Courses from '@/pages/Courses/Courses'
import Home from '@/pages/Home/Home'
import Login from '@/pages/Login/Login'
import NotFound from '@/pages/NotFound/NotFound'
import NotebookDetail from '@/pages/NotebookDetail/NotebookDetail'
import Notebooks from '@/pages/Notebooks/Notebooks'
import Profile from '@/pages/Profile/Profile'
import TopicDetail from '@/pages/TopicDetail/TopicDetail'
import TopicPdf from '@/pages/TopicPdf/TopicPdf'
import CourseEditor from '@/pages/Admin/CourseEditor/CourseEditor'
import CourseList from '@/pages/Admin/CourseList/CourseList'
import Dashboard from '@/pages/Admin/Dashboard/Dashboard'
import Files from '@/pages/Admin/Files/Files'
import Users from '@/pages/Admin/Users/Users'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'about', element: <About /> },
      { path: 'cursos', element: <Courses /> },
      { path: 'cursos/:slug', element: <CourseDetail /> },
      { path: 'cursos/:slug/:topicSlug', element: <TopicDetail /> },
      { path: 'login', element: <Login /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: 'cursos/:slug/:topicSlug/pdf', element: <TopicPdf /> },
  {
    element: <RequireAuth />,
    children: [
      { path: 'cambiar-password', element: <ChangePassword /> },
      {
        element: <RootLayout />,
        children: [
          { path: 'perfil', element: <Profile /> },
          {
            element: <RequireNotebooks />,
            children: [
              { path: 'cuadernos', element: <Notebooks /> },
              { path: 'cuadernos/:id', element: <NotebookDetail /> },
            ],
          },
        ],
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
          { path: 'archivos', element: <Files /> },
          { path: 'usuarios', element: <Users /> },
        ],
      },
    ],
  },
])