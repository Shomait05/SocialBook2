/** Проверки данных и команд: подготовка состояния → dispatch → проверка результата. */
import { describe, expect, it } from 'vitest';
import { createAppStore } from '../../../app/store';
import { COMMENT_MAX_LENGTH, POST_MAX_LENGTH } from '../../../shared/config';
import {
  commentAdded,
  commentRemoved,
  initialSocialState,
  postAdded,
  postEdited,
  postRemoved,
} from './socialSlice';
import { beginEditPost, publishComment, publishPost, saveEditedPost } from './commands';
import {
  commentDraftChanged,
  commentsCollapsed,
  commentsExpanded,
  editClosed,
  editDraftChanged,
  postDraftChanged,
} from '../../feed/model/uiSlice';
import { makeSelectPostComments, selectPostIds } from './selectors';

const makeStore = () => createAppStore({ storage: null, social: initialSocialState });

describe('нормализованные посты и комментарии', () => {
  it('инициализирует два поста и четыре отдельных комментария', () => {
    const state = makeStore().getState();
    expect(state.social.posts.ids).toEqual(['post-1', 'post-2']);
    expect(state.social.comments.ids).toHaveLength(4);
    expect(state.social.posts.entities['post-1']).not.toHaveProperty('comments');
  });

  it('создаёт пост с уникальным ID, датой и очищенным текстом', () => {
    const store = makeStore();
    const action = postAdded('  Новый пост  ');
    store.dispatch(action);
    expect(store.getState().social.posts.entities[action.payload.id]).toMatchObject({
      text: 'Новый пост',
    });
    expect(action.payload.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(postAdded('Другой').payload.id).not.toBe(action.payload.id);
    expect(store.getState().social.posts.ids[0]).toBe(action.payload.id);
  });

  it.each(['', '   ', '\n\t', 'a'.repeat(POST_MAX_LENGTH + 1)])(
    'отклоняет недопустимый текст поста',
    (text) => {
      const store = makeStore();
      const previous = store.getState().social;
      store.dispatch(postAdded(text));
      expect(store.getState().social).toBe(previous);
    },
  );

  it('принимает пост максимальной длины', () => {
    const store = makeStore();
    store.dispatch(postAdded('a'.repeat(POST_MAX_LENGTH)));
    expect(store.getState().social.posts.ids).toHaveLength(3);
  });

  it('редактирует только текст, сохраняя ID, дату и комментарии', () => {
    const store = makeStore();
    const before = store.getState().social.posts.entities['post-1'];
    store.dispatch(postEdited({ id: 'post-1', text: '  Изменённый текст  ' }));
    expect(store.getState().social.posts.entities['post-1']).toEqual({
      ...before,
      text: 'Изменённый текст',
    });
    expect(store.getState().social.comments.ids).toHaveLength(4);
  });

  it('не применяет пустое редактирование и обрабатывает неизвестный ID', () => {
    const store = makeStore();
    const previous = store.getState().social;
    store.dispatch(postEdited({ id: 'post-1', text: '   ' }));
    store.dispatch(postEdited({ id: 'missing', text: 'Текст' }));
    store.dispatch(postRemoved('missing'));
    store.dispatch(commentRemoved('missing'));
    expect(store.getState().social).toBe(previous);
  });

  it('одним событием удаляет пост и только связанные с ним комментарии', () => {
    const store = makeStore();
    store.dispatch(postRemoved('post-1'));
    const state = store.getState().social;
    expect(state.posts.entities['post-1']).toBeUndefined();
    expect(state.comments.ids).toHaveLength(2);
    expect(
      Object.values(state.comments.entities).every((comment) => comment.postId === 'post-2'),
    ).toBe(true);
  });

  it('добавляет комментарий и вычисляет новое количество через selector', () => {
    const store = makeStore();
    const selector = makeSelectPostComments();
    const action = commentAdded('post-1', '  Ещё один комментарий  ');
    store.dispatch(action);
    expect(store.getState().social.comments.entities[action.payload.id].text).toBe(
      'Ещё один комментарий',
    );
    expect(selector(store.getState(), 'post-1')).toHaveLength(3);
    store.dispatch(commentRemoved(action.payload.id));
    expect(selector(store.getState(), 'post-1')).toHaveLength(2);
  });

  it('не создаёт пустой, слишком длинный или потерявший пост комментарий', () => {
    const store = makeStore();
    store.dispatch(commentAdded('post-1', ' '));
    store.dispatch(commentAdded('post-1', 'a'.repeat(COMMENT_MAX_LENGTH + 1)));
    store.dispatch(commentAdded('missing', 'Комментарий'));
    expect(store.getState().social.comments.ids).toHaveLength(4);
  });

  it('не изменяет исходное состояние или предыдущий снимок', () => {
    const store = makeStore();
    const previous = store.getState().social;
    store.dispatch(postEdited({ id: 'post-1', text: 'Другой текст' }));
    expect(previous.posts.entities['post-1'].text).toBe(
      initialSocialState.posts.entities['post-1'].text,
    );
  });

  it('сохраняет ссылку на список ID при изменении только черновика', () => {
    const store = makeStore();
    const ids = selectPostIds(store.getState());
    store.dispatch(postDraftChanged('Черновик'));
    expect(selectPostIds(store.getState())).toBe(ids);
  });
});

describe('actions форм и редактирования', () => {
  it('публикует и очищает только успешно отправленный черновик поста', () => {
    const store = makeStore();
    store.dispatch(postDraftChanged('   '));
    expect(store.dispatch(publishPost())).toBe(false);
    expect(store.getState().ui.postDraft).toBe('   ');
    expect(store.getState().ui.postError).toContain('Введите текст');
    store.dispatch(postDraftChanged('Готовый пост'));
    expect(store.dispatch(publishPost())).toBe(true);
    expect(store.getState().ui.postDraft).toBe('');
    expect(store.getState().social.posts.ids).toHaveLength(3);
  });

  it('сохраняет комментарий при сворачивании и независимо раскрывает карточки', () => {
    const store = makeStore();
    store.dispatch(commentDraftChanged({ postId: 'post-1', text: 'Не отправлен' }));
    store.dispatch(commentsCollapsed('post-1'));
    store.dispatch(commentsExpanded('post-1'));
    expect(store.getState().ui.comments['post-1']).toMatchObject({
      expanded: true,
      text: 'Не отправлен',
    });
    expect(store.getState().ui.comments['post-2'].expanded).toBe(true);
  });

  it('публикует комментарий и не очищает черновик другого поста', () => {
    const store = makeStore();
    store.dispatch(commentDraftChanged({ postId: 'post-1', text: 'Добавить' }));
    store.dispatch(commentDraftChanged({ postId: 'post-2', text: 'Оставить' }));
    expect(store.dispatch(publishComment('post-1'))).toBe(true);
    expect(store.getState().ui.comments['post-1'].text).toBe('');
    expect(store.getState().ui.comments['post-2'].text).toBe('Оставить');
    expect(store.dispatch(publishComment('missing'))).toBe(false);
  });

  it('отклоняет пустой комментарий и показывает ошибку только в его форме', () => {
    const store = makeStore();
    expect(store.dispatch(publishComment('post-2'))).toBe(false);
    expect(store.getState().ui.comments['post-2'].error).toContain('Введите комментарий');
    expect(store.getState().social.comments.ids).toHaveLength(4);
  });

  it('отменяет изменение без записи в пост, затем сохраняет подтверждённое изменение', () => {
    const store = makeStore();
    const original = store.getState().social.posts.entities['post-1'].text;
    store.dispatch(beginEditPost('post-1'));
    expect(store.getState().ui.editing?.text).toBe(original);
    store.dispatch(editDraftChanged('Не сохранять'));
    store.dispatch(editClosed());
    expect(store.getState().social.posts.entities['post-1'].text).toBe(original);
    store.dispatch(beginEditPost('post-1'));
    store.dispatch(editDraftChanged('Подтверждённый текст'));
    expect(store.dispatch(saveEditedPost())).toBe(true);
    expect(store.getState().social.posts.entities['post-1'].text).toBe('Подтверждённый текст');
    expect(store.getState().ui.editing).toBeNull();
  });

  it('не закрывает окно при недопустимом редактировании', () => {
    const store = makeStore();
    store.dispatch(beginEditPost('post-1'));
    store.dispatch(editDraftChanged(' '));
    expect(store.dispatch(saveEditedPost())).toBe(false);
    expect(store.getState().ui.editing?.error).toContain('Текст поста');
  });
});

describe('защита черновиков от отклонённых domain actions', () => {
  // Эти случаи проверяют поведение всего store, а не только отдельного social reducer.
  it('не очищает черновик поста, если postAdded отклонён', () => {
    const store = makeStore();
    store.dispatch(postDraftChanged('Этот текст ещё нужен'));
    store.dispatch(postAdded('   '));
    expect(store.getState().ui.postDraft).toBe('Этот текст ещё нужен');
    expect(store.getState().social.posts.ids).toHaveLength(2);
  });

  it('не очищает черновик комментария, если commentAdded отклонён', () => {
    const store = makeStore();
    store.dispatch(commentDraftChanged({ postId: 'post-1', text: 'Не терять комментарий' }));
    store.dispatch(commentAdded('post-1', '   '));
    expect(store.getState().ui.comments['post-1'].text).toBe('Не терять комментарий');
    expect(store.getState().social.comments.ids).toHaveLength(4);
  });

  it('не закрывает редактирование, если postEdited не изменил данные', () => {
    const store = makeStore();
    store.dispatch(beginEditPost('post-1'));
    store.dispatch(editDraftChanged('Оставить черновик в окне'));
    store.dispatch(postEdited({ id: 'post-1', text: '   ' }));
    expect(store.getState().ui.editing?.text).toBe('Оставить черновик в окне');
  });
});
