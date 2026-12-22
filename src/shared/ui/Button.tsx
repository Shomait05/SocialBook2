import type { ComponentPropsWithRef } from 'react';

export function Button({
  variant = 'primary',
  size = 'small',
  className = '',
  type = 'button',
  ...props
}: ComponentPropsWithRef<'button'> & { variant?: 'primary' | 'danger'; size?: 'small' | 'large' }) {
  return (
    <button
      type={type}
      className={`button button--${variant} button--${size} ${className}`}
      {...props}
    />
  );
}
