import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithStore } from '../test/helpers';
import { App } from './App';

describe('feed user journeys', () => {
  it('publishes a post, toggles its like and saves it into the saved view', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const input = screen.getByRole('textbox', { name: 'Post text' });
    expect(screen.getByRole('button', { name: 'Post' })).toBeDisabled();
    await user.type(input, 'My first Social Book post');
    await user.click(screen.getByRole('button', { name: 'Post' }));
    const article = screen.getByText('My first Social Book post').closest('article')!;
    expect(input).toHaveValue('');
    const like = within(article).getByRole('button', { name: 'Like' });
    await user.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'true');
    await user.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'false');
    await user.click(within(article).getByRole('button', { name: 'Save post' }));
    await user.click(screen.getByRole('button', { name: /Saved posts/ }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByText('My first Social Book post')).toBeVisible();
  });

  it('adds a comment by Enter, preserves Shift+Enter and deletes an owned comment', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const article = screen.getAllByRole('article')[0];
    await user.click(within(article).getByRole('button', { name: 'Comment' }));
    const input = within(article).getByRole('textbox', { name: 'Write a comment' });
    await user.type(input, 'My comment{Shift>}{Enter}{/Shift}second line');
    expect(input).toHaveValue('My comment\nsecond line');
    await user.keyboard('{Enter}');
    expect(within(article).getByText(/My comment.*second line/)).toBeVisible();
    expect(input).toHaveValue('');
    await user.click(within(article).getByRole('button', { name: 'Delete your comment' }));
    expect(within(article).queryByText(/My comment.*second line/)).not.toBeInTheDocument();
  });

  it('edits an owned post and confirms deletion with its comments', async () => {
    const user = userEvent.setup();
    const { store } = renderWithStore(<App />);
    const article = screen.getAllByRole('article')[0];
    await user.click(within(article).getByRole('button', { name: 'Edit your post' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit post' });
    await user.clear(within(dialog).getByRole('textbox', { name: 'Edit post text' }));
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Edit post text' }),
      'My edited post',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('My edited post')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(within(article).getByRole('button', { name: 'Delete your post' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('My edited post')).toBeVisible();
    await user.click(within(article).getByRole('button', { name: 'Delete your post' }));
    await user.click(screen.getByRole('button', { name: 'Delete post' }));
    expect(screen.queryByText('My edited post')).not.toBeInTheDocument();
    expect(store.getState().social.comments.ids).toHaveLength(0);
  });

  it('searches by text or author and recovers from an empty search', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    const search = screen.getByRole('searchbox', { name: 'Search posts' });
    await user.type(search, 'ALISON');
    expect(screen.getAllByRole('article')).toHaveLength(1);
    await user.clear(search);
    await user.type(search, 'There is absolutely no match');
    expect(screen.getByText('No matching posts')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Back to feed' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('renders markup as plain text and offers ownership controls only on owned posts', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);
    expect(screen.getAllByRole('button', { name: 'Edit your post' })).toHaveLength(1);
    const markup = '<img src=x onerror=alert(1)>';
    await user.type(screen.getByRole('textbox', { name: 'Post text' }), markup);
    await user.click(screen.getByRole('button', { name: 'Post' }));
    const text = screen.getByText(markup);
    expect(text).toBeVisible();
    expect(text.querySelector('img')).toBeNull();
  });
});
