import React from 'react';
import clsx from 'clsx';

const Progress = React.forwardRef(({ 
  value = 0, 
  max = 100,
  size = 'default',
  variant = 'default',
  showLabel = false,
  className,
  ...props 
}, ref) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  
  const baseClasses = 'w-full overflow-hidden bg-gray-200 rounded-full';
  
  const sizes = {
    default: 'h-2',
    sm: 'h-1',
    lg: 'h-3'
  };

  const variants = {
    default: 'bg-blue-600',
    success: 'bg-green-600',
    warning: 'bg-yellow-600',
    error: 'bg-red-600',
    info: 'bg-blue-600'
  };

  const progressClasses = clsx(
    'h-full transition-all duration-300 ease-out',
    variants[variant]
  );

  const containerClasses = clsx(
    baseClasses,
    sizes[size],
    className
  );

  return (
    <div className="w-full">
      <div
        ref={ref}
        className={containerClasses}
        {...props}
      >
        <div
          className={progressClasses}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <div className="mt-1 text-xs text-gray-600 text-right">
          {percentage.toFixed(1)}%
        </div>
      )}
    </div>
  );
});

Progress.displayName = 'Progress';

export { Progress }; 