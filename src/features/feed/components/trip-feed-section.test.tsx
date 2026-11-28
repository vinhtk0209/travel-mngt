import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { FeedPost } from '../api'
import { TripFeedSection } from './trip-feed-section'

const { removePost } = vi.hoisted(() => ({ removePost: vi.fn().mockResolvedValue(undefined) }))

vi.mock('../hooks', () => ({
  useTripFeed: () => ({
    data: [{ id: 'post-1', author_id: 'user-1', created_at: new Date().toISOString(),
      pinned: false, content: 'A trip memory', trip_item_id: null, images: [], reactions: [], comments: [] } as unknown as FeedPost],
    isError: false,
    isLoading: false,
  }),
  useFeedActions: () => ({
    create: { isPending: false },
    remove: { isPending: false, mutateAsync: removePost },
  }),
}))
vi.mock('@/features/trip-items/hooks', () => ({ useTripItems: () => ({ data: [] }) }))
vi.mock('@/features/images/hooks', () => ({ useSignedImageUrls: () => ({ urls: {} }) }))
vi.mock('@/features/avatars/hooks', () => ({ useAvatarUrls: () => ({}) }))
vi.mock('@/features/avatars/api', () => ({ resolveAvatarUrl: () => undefined }))
vi.mock('@/i18n/i18n-context', () => ({ useI18n: () => ({ t: (key: string) => key }) }))

beforeEach(() => removePost.mockClear())

it('cancels feed post deletion without calling the mutation, then confirms it once', async () => {
  render(<TripFeedSection tripId="trip-1" members={[]} userId="user-1" isOwner={false} />)

  fireEvent.click(screen.getByRole('button', { name: 'feed.options' }))
  fireEvent.click(screen.getByRole('button', { name: 'feed.delete' }))
  const dialog = screen.getByRole('dialog')
  expect(within(dialog).getByText('feed.deleteConfirm')).toBeTruthy()
  fireEvent.click(within(dialog).getByRole('button', { name: 'common.cancel' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(removePost).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'feed.options' }))
  fireEvent.click(screen.getByRole('button', { name: 'feed.delete' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'feed.delete' }))
  await waitFor(() => expect(removePost).toHaveBeenCalledTimes(1))
  expect(removePost).toHaveBeenCalledWith(expect.objectContaining({ id: 'post-1' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})
