import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

const Card = React.forwardRef(({ 
  children, 
  className, 
  elevation = 1, 
  hover = true, 
  animate = true,
  ...props 
}, ref) => {
  const cardClasses = clsx(
    'bg-white rounded-lg border border-gray-100',
    hover && 'transition-all duration-200 hover:shadow-lg hover:border-gray-200',
    className
  );

  const CardComponent = animate ? motion.div : 'div';
  const cardProps = animate ? {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3 }
  } : {};

  return (
    <CardComponent
      ref={ref}
      className={cardClasses}
      {...cardProps}
      {...props}
    >
      {children}
    </CardComponent>
  );
});

Card.displayName = 'Card';

const CardHeader = React.forwardRef(({ 
  children, 
  className, 
  title,
  subtitle,
  action,
  avatar,
  ...props 
}, ref) => {
  return (
    <div
      ref={ref}
      className={clsx('p-4 pb-2', className)}
      {...props}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {avatar && (
            <div className="flex-shrink-0">
              {avatar}
            </div>
          )}
          <div>
            {title && (
              <h3 className="text-lg font-semibold text-gray-900">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-sm text-gray-600 mt-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && (
          <div className="flex-shrink-0">
            {action}
          </div>
        )}
      </div>
      {children}
    </div>
  );
});

CardHeader.displayName = 'CardHeader';

const CardContent = React.forwardRef(({ 
  children, 
  className,
  padding = true,
  ...props 
}, ref) => {
  return (
    <div
      ref={ref}
      className={clsx(padding && 'p-4', className)}
      {...props}
    >
      {children}
    </div>
  );
});

CardContent.displayName = 'CardContent';

const CardActions = React.forwardRef(({ 
  children, 
  className,
  ...props 
}, ref) => {
  return (
    <div
      ref={ref}
      className={clsx('p-4 pt-0 flex items-center justify-end gap-2', className)}
      {...props}
    >
      {children}
    </div>
  );
});

CardActions.displayName = 'CardActions';

export { Card, CardHeader, CardContent, CardActions }; 