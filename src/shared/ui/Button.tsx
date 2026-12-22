/** Общая кнопка: одинаковые размеры и цвета для всех форм и карточек. */
import type { ComponentPropsWithRef } from 'react';

export function Button({
  variant = 'primary',
  size = 'small',
  className = '',
  type = 'button',
  ...props
}: ComponentPropsWithRef<'button'> & { variant?: 'primary' | 'danger'; size?: 'small' | 'large' }) {
  // type="button" по умолчанию предотвращает случайную отправку родительской формы.
  // ComponentPropsWithRef сохраняет обычные HTML-атрибуты и ref, поддерживаемый React 19.
  return (
    <button
      type={type}
      className={`button button--${variant} button--${size} ${className}`}
      {...props}
    />
  );
}
