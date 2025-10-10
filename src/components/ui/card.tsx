'use client';

import React, { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const baseClasses = 'rounded-lg border bg-white shadow-sm';
  const combinedClasses = `${baseClasses} ${className}`;
  
  return (
    <div className={combinedClasses} {...props}>
      {children}
    </div>
  );
};

export const CardHeader: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const baseClasses = 'flex flex-col space-y-1.5 p-6';
  const combinedClasses = `${baseClasses} ${className}`;
  
  return (
    <div className={combinedClasses} {...props}>
      {children}
    </div>
  );
};

export const CardTitle: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const baseClasses = 'text-2xl font-semibold leading-none tracking-tight';
  const combinedClasses = `${baseClasses} ${className}`;
  
  return (
    <h3 className={combinedClasses} {...props}>
      {children}
    </h3>
  );
};

export const CardDescription: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const baseClasses = 'text-sm text-gray-500';
  const combinedClasses = `${baseClasses} ${className}`;
  
  return (
    <p className={combinedClasses} {...props}>
      {children}
    </p>
  );
};

export const CardContent: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const baseClasses = 'p-6 pt-0';
  const combinedClasses = `${baseClasses} ${className}`;
  
  return (
    <div className={combinedClasses} {...props}>
      {children}
    </div>
  );
};

export const CardFooter: React.FC<CardProps> = ({ className = '', children, ...props }) => {
  const baseClasses = 'flex items-center p-6 pt-0';
  const combinedClasses = `${baseClasses} ${className}`;
  
  return (
    <div className={combinedClasses} {...props}>
      {children}
    </div>
  );
};