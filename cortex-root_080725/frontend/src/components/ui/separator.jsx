import React from 'react';
import clsx from 'clsx';

const Separator = React.forwardRef(({ 
  orientation = 'horizontal',
  className,
  ...props 
}, ref) => {
  const baseClasses = 'shrink-0 bg-gray-200';
  
  const orientations = {
    horizontal: 'h-px w-full',
    vertical: 'h-full w-px'
  };

  const classes = clsx(
    baseClasses,
    orientations[orientation],
    className
  );

  return (
    <div
      ref={ref}
      className={classes}
      {...props}
    />
  );
});

Separator.displayName = 'Separator';

export { Separator }; 