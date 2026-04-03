import React from 'react';
import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { FundManagement } from './pages/FundManagement';
import { FundDetail } from './pages/FundDetail';
import { TargetCalculation } from './pages/TargetCalculation';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      {
        index: true,
        Component: Home,
      },
      {
        path: 'manage',
        Component: FundManagement,
      },
      {
        path: 'fund/:id',
        Component: FundDetail,
      },
      {
        path: 'target',
        Component: TargetCalculation,
      },
    ],
  },
]);
