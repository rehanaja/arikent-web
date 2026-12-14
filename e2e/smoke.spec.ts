import { expect, test } from '@playwright/test';

test('beranda terbuka dan navigasi ke Status Sistem bekerja', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Beranda' })).toBeVisible();

  const menu = page.getByRole('navigation', { name: 'Menu utama' });
  await menu.getByRole('link', { name: 'Status Sistem' }).click();

  await expect(page).toHaveURL(/\/sistem\/status$/);
  await expect(page.getByText('Terhubung', { exact: true })).toBeVisible();
  await expect(page.getByText('Aktif', { exact: true })).toBeVisible();
});

test('drawer di ponsel bisa dipakai dari keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/dashboard');

  const trigger = page.getByRole('button', { name: 'Buka menu' });
  await trigger.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBe(0);
});

test('alamat yang tidak ada menampilkan 404', async ({ page }) => {
  const response = await page.goto('/tidak-ada');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
});
