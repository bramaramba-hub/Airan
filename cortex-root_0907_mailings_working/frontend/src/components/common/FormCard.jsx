import React from 'react';

const FormCard = ({
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
  onClose,
  showClose = false,
}) => (
  <div
    className={`rounded-lg shadow-xl w-full ${maxWidth} text-gray-800 overflow-hidden`}
    style={{ backgroundColor: '#F5FAF5' }}
  >
    <div className="px-8 py-2 rounded-t-lg flex items-center justify-between" style={{ backgroundColor: '#00401F' }}>
      <div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        {subtitle && (
          <p className="text-xs text-white mt-0.5">{subtitle}</p>
        )}
      </div>
      {showClose && (
        <button
          onClick={onClose}
          className="text-white text-lg font-bold px-2 hover:text-green-200"
          aria-label="Close"
          style={{ backgroundColor: '#00401F', borderRadius: '0.25rem' }}
        >
          ×
        </button>
      )}
    </div>
    <div className="px-4 py-6">{children}</div>
  </div>
);

export default FormCard; 