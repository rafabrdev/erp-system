import React from 'react';

// Simple tooltip implementation
export const TooltipProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};

export const Tooltip: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};

export const TooltipTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>((props, ref) => {
  return <button ref={ref} {...props} />;
});
TooltipTrigger.displayName = 'TooltipTrigger';

export const TooltipContent: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className 
}) => {
  return (
    <div className={`absolute z-50 px-3 py-1.5 text-sm bg-gray-900 text-white rounded ${className}`}>
      {children}
    </div>
  );
};
