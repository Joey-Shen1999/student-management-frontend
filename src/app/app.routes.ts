import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { AuthService } from './services/auth.service';

import { teacherRouteGuard } from './guards/teacher-route.guard';
import { adminOnlyGuard } from './guards/admin-only.guard';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { Login } from './pages/login/login';
import { EQAO_GRADE_9_MOCK } from './pages/eqao/eqao-exam-name';
import { TeacherDashboardComponent } from './pages/teacher-dashboard/teacher-dashboard.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  { path: 'login', component: Login },
  {
    path: 'global-ielts-eqao',
    title: EQAO_GRADE_9_MOCK.title,
    loadComponent: () =>
      import('./pages/eqao/eqao.component').then(m => m.EqaoComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./pages/register/register.component').then((m) => m.RegisterComponent),
  },

  {
    path: 'change-password',
    loadComponent: () =>
      import('./pages/change-password/change-password.component').then(
        (m) => m.ChangePasswordComponent
      ),
    data: {
      passwordMode: 'set',
    },
  },

  {
    path: 'account',
    loadComponent: () =>
      import('./pages/change-password/change-password.component').then(
        (m) => m.ChangePasswordComponent
      ),
    data: {
      passwordMode: 'change',
    },
  },

  {
    path: 'account/profile',
    loadComponent: () =>
      import('./pages/account-profile/account-profile.component').then(
        (m) => m.AccountProfileComponent
      ),
  },

  { path: 'dashboard', component: DashboardComponent },
  {
    path: 'student/mock-exams/osslt',
    canActivate: [() => {
      const auth = inject(AuthService);
      const session = auth.getSession();
      if (session?.role?.toUpperCase() === 'STUDENT' && auth.getAuthorizationHeaderValue()) return true;
      return inject(Router).createUrlTree([session && auth.getAuthorizationHeaderValue() ? '/teacher/dashboard' : '/login']);
    }],
    loadComponent: () =>
      import('./pages/osslt-practice/osslt-practice.component').then(module => module.OssltPracticeComponent),
  },
  {
    path: 'student/mock-exams',
    canActivate: [() => {
      const session = inject(AuthService).getSession();
      if (session?.role?.toUpperCase() === 'STUDENT') return true;
      return inject(Router).createUrlTree([session ? '/teacher/dashboard' : '/login']);
    }],
    loadComponent: () =>
      import('./pages/mock-exams/mock-exams.component').then(module => module.MockExamsComponent),
  },

  {
    path: 'student/profile',
    loadComponent: () =>
      import('./pages/student-profile/student-profile').then((m) => m.StudentProfile),
  },

  {
    path: 'student/university-goals',
    loadComponent: () =>
      import('./pages/student-university-goals/student-university-goals.component').then(
        (m) => m.StudentUniversityGoalsComponent
      ),
  },

  {
    path: 'student/documents',
    loadComponent: () =>
      import('./pages/student-documents/student-documents.component').then(
        (m) => m.StudentDocumentsComponent
      ),
  },

  {
    path: 'student/course-plan',
    loadComponent: () =>
      import('./pages/student-course-plan/student-course-plan.component').then(
        (m) => m.StudentCoursePlanComponent
      ),
  },

  {
    path: 'student/interview-course',
    loadComponent: () =>
      import('./pages/student-interview-course/student-interview-course.component').then(
        (m) => m.StudentInterviewCourseComponent
      ),
  },

  {
    path: 'student/ielts',
    loadComponent: () =>
      import('./pages/ielts-tracking/ielts-tracking.component').then((m) => m.IeltsTrackingComponent),
  },

  {
    path: 'student/osslt',
    loadComponent: () =>
      import('./pages/student-osslt/student-osslt.component').then((m) => m.StudentOssltComponent),
  },

  {
    path: 'student/volunteer',
    loadComponent: () =>
      import('./pages/student-volunteer/student-volunteer.component').then(
        (m) => m.StudentVolunteerComponent
      ),
  },

  {
    path: 'student/extracurricular',
    loadComponent: () =>
      import('./pages/extracurricular-tracking/extracurricular-tracking.component').then(
        (m) => m.ExtracurricularTrackingComponent
      ),
  },

  {
    path: 'teacher',
    canActivateChild: [teacherRouteGuard],
    children: [
      { path: 'dashboard', component: TeacherDashboardComponent },
      { path: 'forms', loadComponent: () => import('./pages/teacher-forms/teacher-forms.component').then(m => m.TeacherFormsComponent) },

      {
        path: 'invites',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/teacher-invites/teacher-invites.component').then(
            (m) => m.TeacherInvitesComponent
          ),
      },

      {
        path: 'teachers',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/teacher-management/teacher-management.component').then(
            (m) => m.TeacherManagementComponent
          ),
      },

      {
        path: 'students/:studentId/profile',
        loadComponent: () =>
          import('./pages/student-profile/student-profile').then((m) => m.StudentProfile),
      },

      {
        path: 'students/:studentId/university-goals',
        loadComponent: () =>
          import('./pages/student-university-goals/student-university-goals.component').then(
            (m) => m.StudentUniversityGoalsComponent
          ),
      },

      {
        path: 'students/:studentId/graduation-applications/setup',
        loadComponent: () =>
          import('./pages/graduation-application-setup/graduation-application-setup.component').then(
            (m) => m.GraduationApplicationSetupComponent
          ),
      },

      {
        path: 'students/:studentId/graduation-applications',
        loadComponent: () =>
          import('./pages/graduation-applications/graduation-applications.component').then(
            (m) => m.GraduationApplicationsComponent
          ),
      },

      {
        path: 'students/:studentId/course-plan',
        loadComponent: () =>
          import('./pages/student-course-plan/student-course-plan.component').then(
            (m) => m.StudentCoursePlanComponent
          ),
      },

      {
        path: 'students/:studentId/ielts',
        loadComponent: () =>
          import('./pages/ielts-tracking/ielts-tracking.component').then(
            (m) => m.IeltsTrackingComponent
          ),
      },

      {
        path: 'students/:studentId/osslt',
        loadComponent: () =>
          import('./pages/osslt-tracking/osslt-tracking.component').then(
            (m) => m.OssltTrackingComponent
          ),
      },

      {
        path: 'students/:studentId/volunteer',
        loadComponent: () =>
          import('./pages/teacher-student-volunteer-tracking/teacher-student-volunteer-tracking.component').then(
            (m) => m.TeacherStudentVolunteerTrackingComponent
          ),
      },

      {
        path: 'students/:studentId/extracurricular',
        loadComponent: () =>
          import('./pages/extracurricular-tracking/extracurricular-tracking.component').then(
            (m) => m.ExtracurricularTrackingComponent
          ),
      },

      {
        path: 'students',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'courses',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'ielts',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'mock-exams',
        data: { teacher: true },
        loadComponent: () =>
          import('./pages/mock-exams/mock-exams.component').then(module => module.MockExamsComponent),
      },
      {
        path: 'mock-exams/osslt',
        data: { teacherPreview: true },
        loadComponent: () =>
          import('./pages/osslt-practice/osslt-practice.component').then(module => module.OssltPracticeComponent),
      },
      {
        path: 'osslt',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'volunteer',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'extracurricular',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'university-goals',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'graduation',
        loadComponent: () =>
          import('./pages/student-management/student-management.component').then(
            (m) => m.StudentManagementComponent
          ),
      },

      {
        path: 'applications/by-university',
        loadComponent: () =>
          import('./pages/university-application-overview/university-application-overview.component').then(
            (m) => m.UniversityApplicationOverviewComponent
          ),
      },

      {
        path: 'applications/interviews',
        loadComponent: () =>
          import('./pages/interview-students/interview-students.component').then(
            (m) => m.InterviewStudentsComponent
          ),
      },

      {
        path: 'service-progress',
        loadComponent: () =>
          import('./pages/teacher-service-progress/teacher-service-progress.component').then(
            (m) => m.TeacherServiceProgressComponent
          ),
      },

      {
        path: 'goals',
        loadComponent: () =>
          import('./pages/goal-management/goal-management.component').then(
            (m) => m.GoalManagementComponent
          ),
      },

      {
        path: 'tasks',
        loadComponent: () =>
          import('./pages/info-management/info-management.component').then(
            (m) => m.InfoManagementComponent
          ),
      },

      {
        path: 'change-password',
        loadComponent: () =>
          import('./pages/change-password/change-password.component').then(
            (m) => m.ChangePasswordComponent
          ),
        data: {
          passwordMode: 'set',
        },
      },

      {
        path: 'account',
        loadComponent: () =>
          import('./pages/change-password/change-password.component').then(
            (m) => m.ChangePasswordComponent
          ),
        data: {
          passwordMode: 'change',
        },
      },

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  { path: '**', redirectTo: 'login' },
];
