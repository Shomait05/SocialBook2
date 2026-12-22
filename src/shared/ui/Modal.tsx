/** Нативный dialog обеспечивает модальность, фокус и событие cancel для Escape. */
import { useEffect, useRef, type ReactNode } from 'react';

export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // Запоминаем фокус до открытия: после закрытия вернёмся к кнопке «Изменить».
    const dialog = ref.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    dialog?.querySelector<HTMLTextAreaElement>('textarea')?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      // Cleanup также выполняется при размонтировании и проверках React StrictMode.
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="edit-modal"
      aria-label="Редактирование поста"
      onCancel={(event) => {
        // Закрытием управляет Redux action через onClose, а не только состояние DOM.
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Клик по дочернему полю не закрывает окно; проверяем только область backdrop.
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      {children}
    </dialog>
  );
}
