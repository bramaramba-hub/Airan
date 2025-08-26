import React from 'react';
import { Routes, Route } from 'react-router-dom';
import PartnerList from './common/PartnerList';
import PartnerForm from './common/PartnerForm';

const Partner = () => {
  return (
    <Routes>
      <Route path="/" element={<PartnerList />} />
      <Route path="/add" element={<PartnerForm />} />
      <Route path="/edit/:id" element={<PartnerForm />} />
    </Routes>
  );
};

export default Partner; 