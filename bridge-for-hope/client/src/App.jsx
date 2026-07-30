import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import Campaigns from './pages/Campaigns.jsx';
import CampaignDetail from './pages/CampaignDetail.jsx';
import SignIn from './pages/SignIn.jsx';
import Register from './pages/Register.jsx';
import DonationCallback from './pages/DonationCallback.jsx';
import NotFound from './pages/NotFound.jsx';

import Giving from './pages/donor/Giving.jsx';
import OrganizationDashboard from './pages/ngo/OrganizationDashboard.jsx';
import Beneficiaries from './pages/ngo/Beneficiaries.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import Organizations from './pages/admin/Organizations.jsx';
import Users from './pages/admin/Users.jsx';
import AuditLog from './pages/admin/AuditLog.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="campaigns/:slug" element={<CampaignDetail />} />
        <Route path="sign-in" element={<SignIn />} />
        <Route path="register" element={<Register />} />

        <Route
          path="donations/callback"
          element={
            <ProtectedRoute>
              <DonationCallback />
            </ProtectedRoute>
          }
        />

        <Route
          path="giving"
          element={
            <ProtectedRoute roles={['DONOR']}>
              <Giving />
            </ProtectedRoute>
          }
        />

        <Route
          path="organization"
          element={
            <ProtectedRoute roles={['NGO_ADMIN']}>
              <OrganizationDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="organization/beneficiaries"
          element={
            <ProtectedRoute roles={['NGO_ADMIN', 'PLATFORM_ADMIN']}>
              <Beneficiaries />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['PLATFORM_ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/organizations"
          element={
            <ProtectedRoute roles={['PLATFORM_ADMIN']}>
              <Organizations />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/users"
          element={
            <ProtectedRoute roles={['PLATFORM_ADMIN']}>
              <Users />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/audit-log"
          element={
            <ProtectedRoute roles={['PLATFORM_ADMIN']}>
              <AuditLog />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
