/** Опубликованный пост. UI-черновик хранится отдельно и сюда не попадает. */
export interface Post {
  /** Стабильный уникальный ключ для Redux и React key. */
  id: string;
  /** Обычный текст: React выводит его как текст, а не исполняемый HTML. */
  text: string;
  /** ISO-дата для сортировки; строки подходят для сериализации в JSON. */
  createdAt: string;
}

/** Отдельная сущность: связь с постом задаётся через postId. */
export interface Comment {
  id: string;
  /** ID родительского поста; комментарий без существующего поста не принимается. */
  postId: string;
  text: string;
  createdAt: string;
}
