/** Ввод и нажатия пользователя проходят через реальный Redux store. */
import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithStore } from '../test/helpers';
import { App } from './App';
import { samplePostText } from '../features/social/model/seed';

describe('сценарии макета', () => {
  it('показывает два поста, свёрнутые и раскрытые комментарии', () => {
    renderWithStore(<App />);
    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(2);
    expect(within(articles[0]).getByRole('button', { name: 'Комментарии' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(within(articles[0]).getByText('Количество комментарий - 2')).toBeVisible();
    expect(within(articles[1]).getByRole('button', { name: 'Спрятать' })).toBeVisible();
    expect(within(articles[1]).getAllByRole('listitem')).toHaveLength(2);
  });

  it('добавляет пост по кнопке, очищает форму и выводит текст первой карточкой', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const input = screen.getByRole('textbox', { name: 'Новый пост' });
    await user.type(input, 'Новый пост для проверки');
    await user.click(screen.getByRole('button', { name: 'Добавить пост' }));
    expect(input).toHaveValue('');
    const first = screen.getAllByRole('article')[0];
    expect(within(first).getByText('Новый пост для проверки')).toBeVisible();
    expect(within(first).getByText('Количество комментарий - 0')).toBeVisible();
  });

  it('добавляет пост клавишей Enter и отклоняет повторную пустую отправку', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    await user.type(
      screen.getByRole('textbox', { name: 'Новый пост' }),
      'Публикация с клавиатуры{Enter}',
    );
    expect(screen.getAllByRole('article')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Добавить пост' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Введите текст поста');
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('публикует комментарий, обновляет счётчик, сохраняет неотправленный черновик при сворачивании', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const article = screen.getAllByRole('article')[1];
    const input = within(article).getByRole('textbox', { name: 'Новый комментарий' });
    await user.type(input, 'Мой новый комментарий{Enter}');
    expect(within(article).getByText('Мой новый комментарий')).toBeVisible();
    expect(input).toHaveValue('');
    await user.type(input, 'Не отправлен');
    await user.click(within(article).getByRole('button', { name: 'Спрятать' }));
    expect(within(article).getByText('Количество комментарий - 3')).toBeVisible();
    await user.click(within(article).getByRole('button', { name: 'Комментарии' }));
    expect(within(article).getByRole('textbox', { name: 'Новый комментарий' })).toHaveValue(
      'Не отправлен',
    );
  });

  it('отклоняет пустой комментарий без изменения существующего списка', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const article = screen.getAllByRole('article')[1];
    await user.click(within(article).getByRole('button', { name: 'Добавить комментарий' }));
    expect(within(article).getByRole('alert')).toHaveTextContent('Введите комментарий');
    expect(within(article).getAllByRole('listitem')).toHaveLength(2);
  });

  it('удаляет комментарий и уменьшает счётчик соответствующего поста', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const article = screen.getAllByRole('article')[1];
    await user.click(within(article).getAllByRole('button', { name: 'Удалить комментарий' })[0]);
    expect(within(article).getAllByRole('listitem')).toHaveLength(1);
    await user.click(within(article).getByRole('button', { name: 'Спрятать' }));
    expect(within(article).getByText('Количество комментарий - 1')).toBeVisible();
  });

  it('подтверждает редактирование и отменяет несохранённый текст кнопкой Закрыть', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const article = screen.getAllByRole('article')[0];
    await user.click(within(article).getByRole('button', { name: 'Изменить' }));
    let dialog = screen.getByRole('dialog', { name: 'Редактирование поста' });
    expect(within(dialog).getByRole('textbox', { name: 'Текст поста' })).toHaveValue(
      samplePostText,
    );
    await user.clear(within(dialog).getByRole('textbox', { name: 'Текст поста' }));
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Текст поста' }),
      'Изменённый пост',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Подтвердить' }));
    expect(within(article).getByText('Изменённый пост')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(within(article).getByRole('button', { name: 'Изменить' }));
    dialog = screen.getByRole('dialog');
    await user.clear(within(dialog).getByRole('textbox', { name: 'Текст поста' }));
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Текст поста' }),
      'Отменённый текст',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Закрыть' }));
    expect(within(article).getByText('Изменённый пост')).toBeVisible();
    expect(screen.queryByText('Отменённый текст')).not.toBeInTheDocument();
  });

  it('закрывает диалог через cancel и не сохраняет изменения', async () => {
    const user = userEvent.setup();
    const { store } = renderWithStore(<App />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));
    await user.clear(screen.getByRole('textbox', { name: 'Текст поста' }));
    await user.type(screen.getByRole('textbox', { name: 'Текст поста' }), 'Отмена через Escape');
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().social.posts.entities['post-1'].text).toBe(samplePostText);
  });

  it('оставляет диалог открытым при попытке сохранить пустой пост', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));
    await user.clear(screen.getByRole('textbox', { name: 'Текст поста' }));
    await user.click(screen.getByRole('button', { name: 'Подтвердить' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Текст поста');
  });

  it('удаляет пост вместе с его комментариями и очищает связанную UI-запись', async () => {
    const user = userEvent.setup();
    const { store } = renderWithStore(<App />);
    await user.click(screen.getByRole('button', { name: 'Удалить пост' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(store.getState().social.comments.ids).toHaveLength(2);
    expect(store.getState().social.posts.entities['post-1']).toBeUndefined();
  });

  it('показывает пустое состояние после удаления всех постов', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    await user.click(screen.getByRole('button', { name: 'Удалить пост' }));
    await user.click(screen.getByRole('button', { name: 'Спрятать' }));
    await user.click(screen.getByRole('button', { name: 'Удалить пост' }));
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.getByText('Постов пока нет. Добавьте первый пост.')).toBeVisible();
  });

  it('выводит HTML как текст, не создавая исполняемые элементы', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const markup = '<img src=x onerror=alert(1)>';
    await user.type(screen.getByRole('textbox', { name: 'Новый пост' }), markup);
    await user.click(screen.getByRole('button', { name: 'Добавить пост' }));
    const content = screen.getByText(markup);
    expect(content).toBeVisible();
    expect(content.querySelector('img')).toBeNull();
  });
});
