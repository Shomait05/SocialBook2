/** Проверки JSON, повреждения сохранения, потерянных связей и ошибок хранилища. */
import { describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../../app/store';
import { STORAGE_KEY } from '../../../shared/config';
import { memoryStorage } from '../../../test/helpers';
import { postDraftChanged } from '../../feed/model/uiSlice';
import { deserializeSocial, readSnapshot, serializeSocial } from './persistence';
import { commentAdded, initialSocialState, postAdded, postRemoved } from './socialSlice';

describe('сохранение и восстановление данных', () => {
  it('восстанавливает опубликованные посты и комментарии после перезагрузки', () => {
    const storage = memoryStorage();
    const first = createAppStore({ storage });
    const post = postAdded('Сохранённый пост');
    first.dispatch(post);
    first.dispatch(commentAdded(post.payload.id, 'Сохранённый комментарий'));
    expect(createAppStore({ storage }).getState().social).toEqual(first.getState().social);
  });

  it('не возвращает удалённые примеры при перезагрузке полностью пустой ленты', () => {
    const storage = memoryStorage();
    const first = createAppStore({ storage });
    first.dispatch(postRemoved('post-1'));
    first.dispatch(postRemoved('post-2'));
    const reloaded = createAppStore({ storage }).getState();
    expect(reloaded.social.posts.ids).toEqual([]);
    expect(reloaded.social.comments.ids).toEqual([]);
    expect(reloaded.ui.comments).toEqual({});
  });

  it.each(['broken JSON', '{}', 'null', '{"version":1,"posts":[],"comments":[]}'])(
    'отклоняет повреждённый JSON или несовместимую версию',
    (raw) => {
      expect(deserializeSocial(raw)).toBeNull();
    },
  );

  it('отклоняет повторяющиеся ID, неправильную дату и комментарии без поста', () => {
    const valid = JSON.parse(serializeSocial(initialSocialState));
    expect(
      deserializeSocial(JSON.stringify({ ...valid, posts: [...valid.posts, valid.posts[0]] })),
    ).toBeNull();
    expect(
      deserializeSocial(
        JSON.stringify({ ...valid, comments: [{ ...valid.comments[0], postId: 'missing' }] }),
      ),
    ).toBeNull();
    expect(
      deserializeSocial(
        JSON.stringify({ ...valid, posts: [{ ...valid.posts[0], createdAt: 'bad-date' }] }),
      ),
    ).toBeNull();
  });

  it('загружает примеры с предупреждением при повреждении сохранения', () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, 'broken');
    expect(readSnapshot(storage)).toMatchObject({
      social: initialSocialState,
      error: expect.stringContaining('повреждены'),
    });
  });

  it('обрабатывает недоступное хранилище и исключение чтения', () => {
    expect(readSnapshot(null).error).toContain('недоступно');
    expect(
      readSnapshot({
        getItem: () => {
          throw new Error('Denied');
        },
        setItem: vi.fn(),
      }).error,
    ).toContain('недоступно');
  });

  it('сохраняет живые данные в памяти и предупреждает при исчерпании квоты', () => {
    const store = createAppStore({
      storage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceeded');
        },
      },
    });
    store.dispatch(postAdded('Остаётся на странице'));
    expect(store.getState().social.posts.ids).toHaveLength(3);
    expect(store.getState().ui.storageError).toContain('Не удалось сохранить');
  });

  it('не сохраняет неотправленные черновики или UI actions', () => {
    const setItem = vi.fn();
    const store = createAppStore({ storage: { getItem: () => null, setItem } });
    store.dispatch(postDraftChanged('Не публиковать'));
    expect(setItem).not.toHaveBeenCalled();
    store.dispatch(postAdded('Опубликовать'));
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(setItem.mock.calls[0][1]).not.toContain('Не публиковать');
  });
});
