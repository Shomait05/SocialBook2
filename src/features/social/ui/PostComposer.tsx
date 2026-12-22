/** Форма нового поста: поле управляется Redux, а проверку делает publishPost. */
import { useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { postDraftChanged } from '../../feed/model/uiSlice';
import { publishPost } from '../model/commands';
import { POST_MAX_LENGTH } from '../../../shared/config';
import { Button } from '../../../shared/ui/Button';

export function PostComposer() {
  const dispatch = useAppDispatch();
  const draft = useAppSelector((state) => state.ui.postDraft);
  const error = useAppSelector((state) => state.ui.postError);
  const inputRef = useRef<HTMLInputElement>(null);
  // ref нужен только для фокуса. Сам текст не дублируется в локальном React state.
  return (
    <form
      className="post-composer panel"
      aria-label="Новый пост"
      onSubmit={(event) => {
        // Enter и кнопка проходят через один обработчик без перезагрузки страницы.
        event.preventDefault();
        if (dispatch(publishPost())) inputRef.current?.focus();
      }}
    >
      <div className="post-composer__row">
        {/* Скрытый label даёт доступное имя; placeholder сам по себе label не заменяет. */}
        <label className="visually-hidden" htmlFor="new-post">
          Новый пост
        </label>
        <input
          ref={inputRef}
          id="new-post"
          className="text-input post-composer__input"
          type="text"
          placeholder="Новый пост ..."
          value={draft}
          maxLength={POST_MAX_LENGTH}
          onChange={(event) => dispatch(postDraftChanged(event.target.value))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'post-error' : undefined}
        />
        <Button
          size="large"
          type="submit"
          className="post-composer__button"
          aria-label="Добавить пост"
        >
          Добавить
        </Button>
      </div>
      {error && (
        <p className="form-error" role="alert" id="post-error">
          {error}
        </p>
      )}
    </form>
  );
}
