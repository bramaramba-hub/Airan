import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import DynamicRoute from './components/common/DynamicRoute';
import LoginForm from '../modules/admin/src/components/auth/LoginForm';
import Welcome from '../modules/admin/src/components/common/Welcome';
import ContactForm from '../modules/crm/components/ContactForm';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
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
        <Route path="*" element={<DynamicRoute />} />
      </Route>
    </Routes>
  );
}

export default App; 