'use client';

import { forwardRef } from 'react';

const Input = forwardRef(function Input(
    {
        label,
        type = 'text',
        error,
        className = '',
        ...props
    },
    ref
) {
    return (
        <div className="w-full">
            {label && (
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {label}
                </label>
            )}
            <input
                ref={ref}
                type={type}
                className={`
          w-full px-4 py-2 rounded-lg border
          bg-card text-card-foreground
          ${error ? 'border-red-500' : 'border-border'}
          focus:outline-none focus:ring-2 
          ${error ? 'focus:ring-red-500' : 'focus:ring-blue-500 dark:focus:ring-blue-400'}
          focus:border-transparent
          transition-all duration-200
          placeholder:text-gray-400 dark:placeholder:text-gray-500
          ${className}
        `}
                {...props}
            />
            {error && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}
        </div>
    );
});

export default Input;
