// Main App component managing routing, CartDrawer, Checkout, Customer Portal & Admin
import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import type { Page } from './types';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import PackagesPage from './pages/PackagesPage';
import PortfolioPage from './pages/PortfolioPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import AdminPage from './pages/AdminPage';
import AuthPage from './pages/AuthPage';
import CheckoutPage from './pages/CheckoutPage';
import TrackOrderPage from './pages/TrackOrderPage';
import CustomerPortalPage from './pages/CustomerPortalPage';
import ScrollToTop from './components/ScrollToTop';

const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState(window.location.hash || '#/');
  const { user, loading } = useAuth();

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPath(window.location.hash || '#/');
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (path: string) => {
    if (`#${path}` !== window.location.hash) {
      window.location.hash = path;
    }
  };

  const setCurrentPage = (page: Page, slug?: string) => {
    let path;
    switch (page) {
      case 'Home': path = '/'; break;
      case 'ServiceDetail': path = slug ? `/servicedetail/${slug}` : '/services'; break;
      case 'Auth': path = '/auth'; break;
      case 'Admin': path = '/admin'; break;
      case 'Checkout': path = '/checkout'; break;
      case 'Account': path = '/account'; break;
      case 'TrackOrder': path = '/track-order'; break;
      default: path = `/${page.toLowerCase()}`;
    }
    navigate(path);
  };

  const rawHash = currentPath.substring(1); // remove '#'
  const path = rawHash.split('?')[0]; // strip query params for route matching
  const pathSegments = path.split('/');

  const isAdminRoute = path.startsWith('/admin');
  const isAuthRoute = path.startsWith('/auth');

  useEffect(() => {
    if (!loading) {
      if (isAdminRoute && (!user || user.role !== 'ADMIN')) {
        navigate('/auth');
      } else if (isAuthRoute && user) {
        navigate(user.role === 'ADMIN' ? '/admin' : '/account');
      }
    }
  }, [isAdminRoute, isAuthRoute, user, loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-xl font-semibold text-gray-700">Loading Application...</div>
      </div>
    );
  }

  if (isAdminRoute) {
    if (!user || user.role !== 'ADMIN') {
      return <div className="flex items-center justify-center h-screen">Redirecting to login...</div>;
    }
    return <AdminPage />;
  }

  if (isAuthRoute) {
    if (user) {
      return <div className="flex items-center justify-center h-screen">Redirecting...</div>;
    }
    return <AuthPage setCurrentPage={setCurrentPage} />;
  }

  let pageComponent;
  let currentPage: Page = 'Home';
  const pageName = pathSegments[1];

  if (path === '/' || path === '' || pageName === 'home') {
    currentPage = 'Home';
    pageComponent = <HomePage setCurrentPage={setCurrentPage} />;
  } else if (pageName === 'servicedetail' && pathSegments[2]) {
    currentPage = 'ServiceDetail';
    const slug = pathSegments[2];
    pageComponent = <ServiceDetailPage slug={slug} />;
  } else if (pageName === 'services') {
    currentPage = 'Services';
    pageComponent = <ServicesPage setCurrentPage={setCurrentPage} />;
  } else if (pageName === 'packages') {
    currentPage = 'Packages';
    pageComponent = <PackagesPage setCurrentPage={setCurrentPage} />;
  } else if (pageName === 'portfolio') {
    currentPage = 'Portfolio';
    pageComponent = <PortfolioPage />;
  } else if (pageName === 'about') {
    currentPage = 'About';
    pageComponent = <AboutPage />;
  } else if (pageName === 'contact') {
    currentPage = 'Contact';
    pageComponent = <ContactPage />;
  } else if (pageName === 'checkout') {
    currentPage = 'Checkout';
    pageComponent = <CheckoutPage setCurrentPage={setCurrentPage} />;
  } else if (pageName === 'track-order' || pageName === 'trackorder') {
    currentPage = 'TrackOrder';
    pageComponent = <TrackOrderPage />;
  } else if (pageName === 'account') {
    currentPage = 'Account';
    pageComponent = <CustomerPortalPage setCurrentPage={setCurrentPage} />;
  } else {
    currentPage = 'Home';
    pageComponent = <HomePage setCurrentPage={setCurrentPage} />;
  }

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <main className="flex-grow">{pageComponent}</main>
      <Footer />
      <CartDrawer setCurrentPage={setCurrentPage} />
      <ScrollToTop />
    </div>
  );
};

export default App;
