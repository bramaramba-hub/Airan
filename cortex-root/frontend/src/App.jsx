import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import DynamicRoute from './components/common/DynamicRoute';
import LoginForm from '../modules/admin/src/components/auth/LoginForm';
import Welcome from '../modules/admin/src/components/common/Welcome';
import ContactForm from '../modules/crm/components/ContactForm';
import PartnerForm from '../modules/crm/src/components/common/PartnerForm';
import PartnerList from '../modules/crm/src/components/common/PartnerList';
import Pipeline from '../modules/crm/src/components/common/Pipeline';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  console.log('🎬 App component rendered');
  
  return (
    <Routes>
      <Route path="/login" element={<LoginForm />} />
      <Route path="/contact" element={<ContactForm />} />
      <Route 
        path="/*" 
        element={
          <PrivateRoute>
            <MainLayout />
          </PrivateRoute>
        } 
      >
        <Route index element={<Welcome />} />
        {/* Partner routes - must come before DynamicRoute */}
        <Route path="crm/partners" element={<PartnerList />} />
        <Route path="crm/partners/add" element={<PartnerForm />} />
        <Route path="crm/partners/edit/:id" element={<PartnerForm />} />
        {/* Pipeline routes */}
        <Route path="crm/pipeline" element={<Pipeline />} />
        <Route path="crm/pipeline/edit/:id" element={<Pipeline />} />
        {/* Test route to verify routing works */}
        <Route path="test" element={<div>Test route works!</div>} />
        {/* Catch-all route - must be last */}
        <Route path="*" element={<DynamicRoute />} />
      </Route>
    </Routes>
  );
}

export default App; 