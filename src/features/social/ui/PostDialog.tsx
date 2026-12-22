/** Черновик окна отделён от поста: закрытие отменяет ввод, подтверждение сохраняет его. */
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { editClosed, editDraftChanged } from '../../feed/model/uiSlice';
import { saveEditedPost } from '../model/commands';
import { POST_MAX_LENGTH } from '../../../shared/config';
import { Modal } from '../../../shared/ui/Modal';
import { Button } from '../../../shared/ui/Button';

export function PostDialog() {
  const dispatch = useAppDispatch();
  const editing = useAppSelector((state) => state.ui.editing);
  // Отсутствие editing означает закрытый диалог — лишний DOM-элемент не создаётся.
  if (!editing) return null;
  return (
    <Modal onClose={() => dispatch(editClosed())}>
      <form
        aria-label="Редактирование поста"
        onSubmit={(event) => {
          event.preventDefault();
          dispatch(saveEditedPost());
        }}
      >
        <label htmlFor="edit-post-text" className="visually-hidden">
          Текст поста
        </label>
        <textarea
          id="edit-post-text"
          className="text-input edit-textarea"
          value={editing.text}
          maxLength={POST_MAX_LENGTH}
          onChange={(event) => dispatch(editDraftChanged(event.target.value))}
          aria-invalid={Boolean(editing.error)}
          aria-describedby={editing.error ? 'edit-error' : undefined}
          onKeyDown={(event) => {
            // Enter создаёт новую строку; Ctrl/Cmd+Enter подтверждает изменение.
            // Во время составного ввода символов (IME) сочетание не перехватываем.
            if (
              (event.ctrlKey || event.metaKey) &&
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              dispatch(saveEditedPost());
            }
          }}
        />
        {editing.error && (
          <p className="form-error" id="edit-error" role="alert">
            {editing.error}
          </p>
        )}
        <div className="modal-actions">
          <Button type="submit" className="modal-actions__confirm">
            Подтвердить
          </Button>
          <Button
            variant="danger"
            className="modal-actions__close"
            onClick={() => dispatch(editClosed())}
          >
            Закрыть
          </Button>
        </div>
      </form>
    </Modal>
  );
}
