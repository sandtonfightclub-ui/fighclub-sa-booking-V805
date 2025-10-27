import React, { useState } from 'react';

interface LocationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LocationsModal: React.FC<LocationsModalProps> = ({ isOpen, onClose }) => {
  const [selectedBranch, setSelectedBranch] = useState('');

  const branches = [
    { value: 'bassonia', label: 'Bassonia Fight Club' },
    { value: 'bellairs', label: 'Bellairs Fight Club' },
    { value: 'boskruin', label: 'Boskruin Fight Club' },
    { value: 'boxburg', label: 'Boxburg Fight Club' },
    { value: 'bryanston', label: 'Bryanston Fight Club' },
    { value: 'clearwater', label: 'Clearwater Fight Club' },
    { value: 'centurion', label: 'Centurion Fight Club' },
    { value: 'dainfern', label: 'Dainfern Fight Club' },
    { value: 'kyalami', label: 'Kyalami Fight Club' },
    { value: 'menlyn', label: 'Menlyn Fight Club' },
    { value: 'morningside', label: 'Morningside Fight Club' },
    { value: 'midrand', label: 'Midrand Fight Club' },
    { value: 'umhlanga', label: 'Umhlanga Fight Club' },
    { value: 'victorypark', label: 'Victory Park Fight Club' },
  ];

  const locationsHTML: { [key: string]: string } = {
    bassonia: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Bassonia Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Bassonia Shopping Centre</p>
    <p><strong>Email:</strong> southside@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 5884</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/XkcshfCUsJwLv2n87" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    bellairs: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Bellairs Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Bellair's Mall</p>
    <p><strong>Email:</strong> bellairs@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6546</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/eXH5eyE8sfbdPHhG8" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    boskruin: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Boskruin Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Summerfield Shopping Centre</p>
    <p><strong>Email:</strong> boskruin@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6456</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/tPZcx5AqzecFgkAM8" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    boxburg: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Boxburg Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> The Terminal</p>
    <p><strong>Email:</strong> boxburg@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6464</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/EDbazEHfQwCuvMPX8" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    bryanston: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Bryanston Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Bryanpark Shopping Centre</p>
    <p><strong>Email:</strong> bryanston@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 5876</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/FPHzpH1pmtdfTyKZ7" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    clearwater: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Clearwater Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Clearwater Crossing</p>
    <p><strong>Email:</strong> clearwater@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 5886</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/sz577Qb1B5oybDRaA" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    centurion: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Centurion Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Mall @ Reds</p>
    <p><strong>Email:</strong> centurion@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 147 4270</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/cuX5q9ZqSPVwr3oY6" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    dainfern: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Dainfern Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Dainfern Square</p>
    <p><strong>Email:</strong> dainfern@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 5883</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/7SxCcyXRZMNA5bP77" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    kyalami: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Kyalami Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Crowthorne Shopping Centre</p>
    <p><strong>Email:</strong> kyalami@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6432</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/GuQ5zoHP7PN9rQ9r8" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    menlyn: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Menlyn Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Menlyn Piazza</p>
    <p><strong>Email:</strong> menlyn@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6345</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/E6LSCCfmTZZ9Ccn78" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    morningside: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Morningside Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Fouche Motors Building</p>
    <p><strong>Email:</strong> morningside@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6544</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/48J2Hns4ZQpHjQNf8" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    midrand: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Midrand Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> 265 15th Road</p>
    <p><strong>Email:</strong> midrand@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6540</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/fCXGaT5QC5zRZywo9" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    umhlanga: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Umhlanga Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> 39 Meridian Road</p>
    <p><strong>Email:</strong> umhlanga@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 6545</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/qvS6Gp4oeEhThde8A" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`,

    victorypark: `<div style="margin-bottom: 30px; font-family: sans-serif; border-radius: 10px; overflow: hidden; box-shadow: 0 0 5px rgba(0,0,0,0.3); width: 100%; max-width: 100%;">
  <div style="background: #fff; border: 2px solid #cc0000; border-radius: 10px 10px 0 0; padding: 12px 20px; font-weight: bold; color: #cc0000; font-size: 22px;">
    📍 Victory Park Fight Club
  </div>
  <div style="background: #1c1c1c; color: #fff; padding: 20px;">
    <p><strong>Location:</strong> Victory Park Shopping Centre</p>
    <p><strong>Email:</strong> victorypark@fightclubsa.com</p>
    <p><strong>Phone:</strong> 087 095 5882</p>
    <p><strong>Mon–Fri:</strong> 5am – 8pm<br>
       <strong>Saturday:</strong> 7am – 12pm<br>
       <strong>Public Holidays:</strong> 7am – 12pm</p>
    <div style="margin-top: 15px; border-radius: 8px; overflow: hidden;">
      <a href="https://maps.app.goo.gl/tvNZbXbyY7Km4qJt5" target="_blank" style="display: block; background: #cc0000; color: white; text-align: center; padding: 15px; text-decoration: none; border-radius: 8px; font-weight: bold;">
        📍 View on Google Maps
      </a>
    </div>
  </div>
</div>`

  };  const handleBranchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedBranch(e.target.value);
  };

  const handleModalClose = () => {
    setSelectedBranch('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-75" 
        onClick={handleModalClose}
      />
      
      {/* Modal Dialog */}
      <div className="relative bg-gray-900 rounded-2xl w-full max-w-4xl max-h-[92vh] mx-4 flex flex-col shadow-2xl">
        {/* Close Button */}
        <button
          onClick={handleModalClose}
          className="absolute top-2 right-3 text-white text-4xl leading-none hover:text-red-500 transition-colors z-10 w-10 h-10 flex items-center justify-center"
          aria-label="Close"
        >
          ×
        </button>
        
        {/* Modal Content */}
        <div className="p-6 overflow-auto">
          <label className="block text-white font-bold mb-2" htmlFor="branch-select">
            Select your branch
          </label>
          <select
            id="branch-select"
            value={selectedBranch}
            onChange={handleBranchChange}
            className="w-full p-3 rounded-xl border-2 border-red-600 bg-gray-800 text-white font-medium mb-4 focus:border-red-500 focus:outline-none appearance-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M5 7l5 6 5-6' fill='none' stroke='%23ffffff' stroke-width='2'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 12px center',
              backgroundSize: '18px'
            }}
          >
            <option value="">Choose a branch</option>
            {branches.map(branch => (
              <option key={branch.value} value={branch.value}>
                {branch.label}
              </option>
            ))}
          </select>
          
          {/* Branch Card */}
          {selectedBranch && locationsHTML[selectedBranch] && (
            <div 
              className="mt-4"
              dangerouslySetInnerHTML={{ __html: locationsHTML[selectedBranch] }}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default LocationsModal;