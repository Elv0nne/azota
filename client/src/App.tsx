import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StudentLayout } from './layouts/StudentLayout';
import { TeacherLayout } from './layouts/TeacherLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentHome } from './pages/student/StudentHome';
import { StudentAssignments } from './pages/student/StudentAssignments';
import { StudentCourses } from './pages/student/StudentCourses';
import { StudentFeed } from './pages/student/StudentFeed';
import { StudentProfile } from './pages/student/StudentProfile';
import { StudentNotifications } from './pages/student/StudentNotifications';
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { TeacherExams } from './pages/teacher/TeacherExams';
import { ExamBuilderPage } from './pages/teacher/ExamBuilderPage';
import { ExamResultsPage } from './pages/teacher/ExamResultsPage';
import { TeacherHomeworks } from './pages/teacher/TeacherHomeworks';
import { HomeworkGradingPage } from './pages/teacher/HomeworkGradingPage';
import { TeacherClasses } from './pages/teacher/TeacherClasses';
import { QuestionBankPage } from './pages/teacher/QuestionBankPage';
import { TeacherAnalyticsPage } from './pages/teacher/TeacherAnalyticsPage';
import { TeacherFeedPage } from './pages/teacher/TeacherFeedPage';
import { ExamTakePage } from './pages/exam/ExamTakePage';
import { ExamResultPage } from './pages/exam/ExamResultPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[#667085]">Đang tải Azota...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/home'} replace />;
};

const StudentLayoutWithBadge: React.FC = () => {
  const [pending, setPending] = useState(0);
  useEffect(() => {
    api('/student/dashboard')
      .then((res) => setPending((res.counts?.todo || 0) + (res.counts?.overdue || 0)))
      .catch(() => {});
  }, []);
  return <StudentLayout pendingCount={pending} />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Public/Authenticated Exam Taking & Result Routes */}
          <Route path="/exam/result/:submissionId" element={<ExamResultPage />} />
          <Route path="/exam/:code" element={<ExamTakePage />} />

          {/* Student Portal */}
          <Route
            path="/student"
            element={
              <ProtectedRoute>
                <StudentLayoutWithBadge />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/student/home" replace />} />
            <Route path="home" element={<StudentHome />} />
            <Route path="assignments" element={<StudentAssignments />} />
            <Route path="courses" element={<StudentCourses />} />
            <Route path="feed" element={<StudentFeed />} />
            <Route path="notifications" element={<StudentNotifications />} />
            <Route path="profile" element={<StudentProfile />} />
          </Route>

          {/* Teacher Portal */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute>
                <TeacherLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/teacher/dashboard" replace />} />
            <Route path="dashboard" element={<TeacherDashboard />} />
            <Route path="exams" element={<TeacherExams />} />
            <Route path="exams/new" element={<ExamBuilderPage />} />
            <Route path="exams/:id/edit" element={<ExamBuilderPage />} />
            <Route path="exams/:id/results" element={<ExamResultsPage />} />
            <Route path="homeworks" element={<TeacherHomeworks />} />
            <Route path="homeworks/:id/grade" element={<HomeworkGradingPage />} />
            <Route path="classes" element={<TeacherClasses />} />
            <Route path="question-bank" element={<QuestionBankPage />} />
            <Route path="analytics" element={<TeacherAnalyticsPage />} />
            <Route path="feed" element={<TeacherFeedPage />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
