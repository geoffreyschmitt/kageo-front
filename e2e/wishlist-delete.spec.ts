import { expect, test } from '@playwright/test'

import { createWish, createWishlist, newPerson } from './helpers'

test('the owner deletes an empty active list from its page', async ({ browser }) => {
    const owner = await newPerson(browser, 'Owner')
    const list = await createWishlist(owner.context.request, 'Doomed list')
    await createWish(owner.context.request, list.id, 'Alpha')

    await owner.page.goto(`/en/wishlist/${list.id}`)
    await owner.page.getByRole('button', { name: 'Delete Wishlist' }).click()
    await owner.page.getByRole('button', { name: 'Delete', exact: true }).click()

    await expect(owner.page).toHaveURL(/\/wishlists$/)
    const gone = await owner.context.request.get(`/api/wishlist/${list.id}`)
    expect(gone.status()).toBe(404)
    await owner.context.close()
})

test('the delete button is hidden once a guest has reserved a wish, and for guests', async ({ browser }) => {
    const owner = await newPerson(browser, 'Owner')
    const guest = await newPerson(browser, 'Guest')
    const list = await createWishlist(owner.context.request, 'Busy list')
    const wish = await createWish(owner.context.request, list.id, 'Alpha')

    await owner.page.goto(`/en/wishlist/${list.id}`)
    await expect(owner.page.getByRole('button', { name: 'Delete Wishlist' })).toBeVisible()

    // A guest never sees it.
    await guest.page.goto(`/en/wishlist/${list.id}`)
    await expect(guest.page.getByRole('heading', { name: 'Busy list' })).toBeVisible()
    await expect(guest.page.getByRole('button', { name: 'Delete Wishlist' })).toHaveCount(0)

    // Activity locks it for the owner too.
    const reserved = await guest.context.request.post('/api/wish/reserve', { data: { wishId: wish.id } })
    expect(reserved.status()).toBe(200)
    await owner.page.reload()
    await expect(owner.page.getByRole('button', { name: 'Add a wish' })).toBeVisible()
    await expect(owner.page.getByRole('button', { name: 'Delete Wishlist' })).toHaveCount(0)

    await owner.context.close()
    await guest.context.close()
})
