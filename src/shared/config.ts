/** Формы, reducers и проверка сохранённых данных используют одни ограничения. */
export const POST_MAX_LENGTH = 3000;
export const COMMENT_MAX_LENGTH = 1000;
// Ограничение количества записей сдерживает рост localStorage и времени рендера.
export const MAX_POSTS = 300;
export const MAX_COMMENTS = 1000;
// Версия в ключе отделяет текущую структуру данных от раннего прототипа.
export const STORAGE_KEY = 'social-book:v2';
