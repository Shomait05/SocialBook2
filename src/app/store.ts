/**
 * Точка сборки Redux store: соединяет данные и UI, подключает сохранение,
 * выводит общие TypeScript-типы. Компоненты не настраивают store самостоятельно.
 */
import {
  combineReducers,
  configureStore,
  createListenerMiddleware,
  type ThunkAction,
  type UnknownAction,
} from '@reduxjs/toolkit';
import socialReducer, { type SocialState } from '../features/social/model/socialSlice';
import uiReducer, { storageErrorChanged } from '../features/feed/model/uiSlice';
import {
  readSnapshot,
  serializeSocial,
  type StoragePort,
} from '../features/social/model/persistence';
import { MAX_COMMENTS, MAX_POSTS, STORAGE_KEY } from '../shared/config';

// social хранит опубликованные сущности, ui — временное состояние интерфейса.
const rootReducer = combineReducers({ social: socialReducer, ui: uiReducer });
export type RootState = ReturnType<typeof rootReducer>;

/** localStorage может быть запрещён браузером, поэтому доступ защищён try/catch. */
function browserStorage(): StoragePort | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Фабрика позволяет каждому тесту создать изолированный store и подставить хранилище в памяти. */
export function createAppStore(
  options: { storage?: StoragePort | null; social?: SocialState } = {},
) {
  const storage = options.storage === undefined ? browserStorage() : options.storage;
  const snapshot = options.social ? { social: options.social, error: '' } : readSnapshot(storage);
  const initialUi = uiReducer(undefined, { type: '@@INIT' });
  // После восстановления удалённого поста не должно остаться UI-записи о нём.
  const comments = Object.fromEntries(
    Object.entries(initialUi.comments).filter(([postId]) => snapshot.social.posts.entities[postId]),
  );
  const listener = createListenerMiddleware<RootState>();

  listener.startListening({
    // Ввод в форму не трогает social, поэтому не запускает лишнюю запись на диск.
    predicate: (_action, current, previous) => current.social !== previous.social,
    effect: (_action, api) => {
      const state = api.getState();
      if (!storage) return;
      let error = '';
      try {
        const serialized = serializeSocial(state.social);
        // Лимиты записи согласованы с проверками при восстановлении данных.
        if (
          state.social.posts.ids.length > MAX_POSTS ||
          state.social.comments.ids.length > MAX_COMMENTS ||
          serialized.length > 10_000_000
        ) {
          throw new Error('Storage capacity exceeded');
        }
        storage.setItem(STORAGE_KEY, serialized);
      } catch {
        // Ошибка сохранения не отменяет изменение в памяти и не обрушает интерфейс.
        error =
          'Не удалось сохранить изменения. Хранилище браузера заполнено или отключено. До перезагрузки данные остаются на странице.';
      }
      if (state.ui.storageError !== error) api.dispatch(storageErrorChanged(error));
    },
  });

  return configureStore({
    reducer: rootReducer,
    preloadedState: {
      social: snapshot.social,
      ui: { ...initialUi, comments, storageError: snapshot.error },
    },
    // Сохраняем стандартные проверки RTK на мутации и несериализуемые значения.
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listener.middleware),
    devTools: import.meta.env.DEV,
  });
}

// Типы берутся из реального store: при добавлении reducer обновятся автоматически.
export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
/** Тип команды, которой доступны dispatch/getState и собственное возвращаемое значение. */
export type AppThunk<Return = void> = ThunkAction<Return, RootState, unknown, UnknownAction>;
