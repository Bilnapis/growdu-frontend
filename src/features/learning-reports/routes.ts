import type { RouteObject } from 'react-router-dom'

export function adminReportRoutes(): RouteObject[] {
  return [
    {
      path: 'reports',
      lazy: async () => ({
        Component: (await import('./AdminReportManagement'))
          .AdminReportManagement,
      }),
    },
    {
      path: 'reports/new',
      lazy: async () => ({
        Component: (await import('./AdminReportFormPage')).AdminReportFormPage,
      }),
    },
    {
      path: 'reports/:groupId',
      lazy: async () => ({
        Component: (await import('./AdminReportDetailPage'))
          .AdminReportDetailPage,
      }),
    },
    {
      path: 'reports/:groupId/edit',
      lazy: async () => ({
        Component: (await import('./AdminReportFormPage')).AdminReportFormPage,
      }),
    },
  ]
}

export function tutorReportRoutes(): RouteObject[] {
  return [
    {
      path: 'tutor/reports',
      lazy: async () => ({
        Component: (await import('./TutorReportManagement'))
          .TutorReportManagement,
      }),
    },
    {
      path: 'tutor/reports/new',
      lazy: async () => ({
        Component: (await import('./TutorReportFormPage')).TutorReportFormPage,
      }),
    },
    {
      path: 'tutor/reports/:groupId',
      lazy: async () => ({
        Component: (await import('./TutorReportDetailPage'))
          .TutorReportDetailPage,
      }),
    },
    {
      path: 'tutor/reports/:groupId/edit',
      lazy: async () => ({
        Component: (await import('./TutorReportFormPage')).TutorReportFormPage,
      }),
    },
  ]
}
