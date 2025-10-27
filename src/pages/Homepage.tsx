import React, { useState } from 'react';
import PackagesExplainedModal from '../components/PackagesExplainedModal';
import PackageBuilderModal from '../components/PackageBuilderModal';
import ViewClassModal from '../components/ViewClassModal';
import LocationsModal from '../components/LocationsModal';

interface ModalState {
  explainer: boolean;
  builder: boolean;
  class: boolean;
  locations: boolean;
}

const Homepage: React.FC = () => {
  const [modals, setModals] = useState<ModalState>({
    explainer: false,
    builder: false,
    class: false,
    locations: false
  });

  const openModal = (modalName: keyof ModalState) => {
    setModals(prev => ({ ...prev, [modalName]: true }));
    document.documentElement.classList.add('fc-no-scroll');
  };

  const closeAllModals = () => {
    setModals({
      explainer: false,
      builder: false,
      class: false,
      locations: false
    });
    document.documentElement.classList.remove('fc-no-scroll');
  };

  // Apply dark theme for homepage
  React.useEffect(() => {
    document.body.classList.add('dark-theme');
    return () => {
      document.body.classList.remove('dark-theme');
    };
  }, []);

  // Handle escape key
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllModals();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  return (
    <div className="min-h-screen relative">
      {/* Hero Background */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: 'url(/media/hero.webp)',
          filter: 'brightness(0.4)'
        }}
      />
      
      {/* Content Overlay */}
      <div className="relative z-10">
        {/* Navigation */}
        <nav className="relative z-20 flex items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center">
            <img 
              src="/media/logo.png" 
              alt="Fight Club SA Logo" 
              className="h-12 w-auto"
            />
          </div>

          {/* Portal Buttons */}
          <div className="flex items-center" style={{display: 'flex', alignItems: 'center', gap: '32px'}}>
            {/* Client Portal - Black styling */}
            <a
              href="#/client-portal/login"
              className="px-6 py-2 bg-black border-2 border-white text-white font-bold text-sm uppercase rounded-full hover:bg-white hover:text-black transition-all duration-200 shadow-lg no-underline inline-block whitespace-nowrap"
            >
              Client Portal
            </a>
            
            {/* Staff Portal - Red styling */}
            <a
              href="#/staff-portal/login"
              className="px-6 py-2 bg-red-600 border-2 border-red-600 text-white font-bold text-sm uppercase rounded-full hover:bg-red-700 hover:border-red-700 transition-all duration-200 shadow-lg no-underline inline-block whitespace-nowrap"
            >
              Staff Portal
            </a>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="relative z-10 max-w-4xl mx-auto px-6 py-16 text-center">
          {/* Main Heading */}
          <h1 className="text-4xl md:text-6xl font-black uppercase text-white mb-4 leading-tight">
            ONE MEMBERSHIP. EVERY CLASS. ANY GYM.
          </h1>
          
          {/* Tagline */}
          <p className="text-lg md:text-xl font-bold text-white mb-2">
            This isn't just a gym — it's where you <strong>FIND YOUR FIGHT.</strong>
          </p>
          
          {/* Subtitle */}
          <p className="text-base md:text-lg text-gray-300 mb-8">
            Build strength that lasts. Break your own boundaries. Fall in love with fitness.
          </p>
        </section>

        {/* Action Buttons */}
        <div className="relative z-10 flex flex-wrap justify-center px-6 pb-16" style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '16px'}}>
          <button
            onClick={() => openModal('explainer')}
            className="bg-white text-red-600 border-2 border-red-600 font-black text-sm uppercase px-6 py-3 rounded-full hover:bg-red-600 hover:text-white transition-all duration-200 shadow-lg min-w-[140px] text-center"
          >
            Packages Explained
          </button>
          
          <button
            onClick={() => openModal('builder')}
            className="bg-white text-black border-2 border-red-600 font-black text-sm uppercase px-6 py-3 rounded-full hover:bg-red-600 hover:text-white transition-all duration-200 shadow-lg min-w-[140px] text-center"
          >
            Build Your Package
          </button>
          
          <button
            onClick={() => openModal('class')}
            className="bg-white text-red-600 border-2 border-red-600 font-black text-sm uppercase px-6 py-3 rounded-full hover:bg-red-600 hover:text-white transition-all duration-200 shadow-lg min-w-[140px] text-center"
          >
            View a BOXFIT Class
          </button>
          
          <button
            onClick={() => openModal('locations')}
            className="bg-white text-red-600 border-2 border-red-600 font-black text-sm uppercase px-6 py-3 rounded-full hover:bg-red-600 hover:text-white transition-all duration-200 shadow-lg min-w-[140px] text-center"
          >
            FIGHTCLUB Locations
          </button>
          
          <a
            href="/#/merch-store"
            className="bg-white text-red-600 border-2 border-red-600 font-black text-sm uppercase px-6 py-3 rounded-full hover:bg-red-600 hover:text-white transition-all duration-200 shadow-lg no-underline inline-block min-w-[140px] text-center"
          >
            Merch Store
          </a>
        </div>


      </div>

      {/* Modals */}
      <PackagesExplainedModal 
        isOpen={modals.explainer} 
        onClose={closeAllModals} 
      />
      <PackageBuilderModal 
        isOpen={modals.builder} 
        onClose={closeAllModals} 
      />
      <ViewClassModal 
        isOpen={modals.class} 
        onClose={closeAllModals} 
      />
      <LocationsModal 
        isOpen={modals.locations} 
        onClose={closeAllModals} 
      />
    </div>
  );
};

export default Homepage;