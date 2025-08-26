import React from 'react';

const ListCard = ({ title, subtitle, actions, children }) => (
  <div className="shadow-lg rounded-b-lg">
    <div
      className="w-full"
      style={{
        backgroundColor: '#F5FAF5',
        borderTopLeftRadius: '0.5rem',
        borderTopRightRadius: '0.5rem',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-8 py-3">
        <div>
          <h2 className="text-xl font-bold text-green-900">{title}</h2>
          {subtitle && (
            <p className="text-xs text-green-900 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center space-x-2 mt-2 sm:mt-0">{actions}</div>
      </div>
    </div>
    <div
      className="w-full bg-white"
      style={{
        borderBottomLeftRadius: '0.5rem',
        borderBottomRightRadius: '0.5rem',
      }}
    >
      {children}
    </div>
  </div>
);

export default ListCard; 