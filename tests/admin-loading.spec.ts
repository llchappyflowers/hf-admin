import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Article, Staff } from '../src/types';

const articleId = '30000000-0000-0000-0000-000000000001';
const categoryId = '20000000-0000-0000-0000-000000000001';
const timestamp = '2026-11-26T01:00:00Z';

function trackScripts(page: Page) {
  const scripts: string[] = [];
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });
  return scripts;
}

async function mockAdmin(page: Page) {
  const profile = { uid: 'admin-id', role: 'admin', name: 'Туршилтын админ', email: 'admin@example.test' };
  const writes: Array<Partial<Article>> = [];
  let article: Partial<Article> | undefined;

  await page.addInitScript(() => {
    if (window.top !== window) return;
    localStorage.setItem('sb-cms-db-auth-token', JSON.stringify({
      access_token: 'local-test-token',
      refresh_token: 'local-test-refresh',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: 'admin-id' },
    }));
  });
  await page.route('**/api/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    const method = route.request().method();

    if (pathname === '/api/auth/me') return route.fulfill({ json: profile });
    if (pathname === '/api/orders') {
      return route.fulfill({ json: { data: [{ id: 'order-id', firstName: 'Номин', status: 'active' }], total: 1 } });
    }
    if (pathname === '/api/staffs') return route.fulfill({ json: { data: [], total: 0 } });
    if (pathname === '/api/categories') {
      return route.fulfill({ json: [{ id: categoryId, name: 'Мэдээ', slug: 'news', createdAt: timestamp }] });
    }
    if (pathname === '/api/articles' || pathname === `/api/articles/${articleId}`) {
      if (method === 'GET') {
        return route.fulfill({ json: pathname.endsWith(articleId) ? article : { data: article ? [article] : [], total: Number(Boolean(article)) } });
      }
      const change = route.request().postDataJSON() as Partial<Article>;
      writes.push(change);
      article = { ...article, ...change, id: articleId, authorId: profile.uid, createdAt: timestamp, updatedAt: timestamp };
      return route.fulfill({ json: article, status: method === 'POST' ? 201 : 200 });
    }
    return route.fulfill({ json: [] });
  });

  return writes;
}

test.beforeEach(async ({ context }) => {
  await context.route('https://fonts.googleapis.com/**', route => route.abort());
});

test('login redirects from a protected editor without loading the editor', async ({ page }) => {
  const scripts = trackScripts(page);
  await page.goto('/articles/new');
  await expect(page).toHaveURL(/\/login$/);
  expect(scripts).not.toContain('/ckeditor.js');
  expect(scripts.some(script => /\/ArticleFormView-/.test(script))).toBe(false);
});

test('dashboard loads the order view only when it is opened', async ({ page }) => {
  const scripts = trackScripts(page);
  await mockAdmin(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Хийх ажил' })).toBeVisible();
  expect(scripts).not.toContain('/ckeditor.js');
  for (const chunk of ['OrdersViewWrapper', 'FileManagerGrid', 'ArticleFormView', 'PageFormView']) {
    expect(scripts.some(script => script.includes(`/${chunk}-`))).toBe(false);
  }

  await page.getByRole('link', { name: 'Захиалга', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Захиалга', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Номин', exact: true })).toBeVisible();
  expect(scripts.some(script => script.includes('/OrdersViewWrapper-'))).toBe(true);
  expect(scripts).not.toContain('/ckeditor.js');
});

test('pending applications can be edited and deleted, returning to the last populated page', async ({ page }) => {
  await mockAdmin(page);
  let application: Staff | null = {
    id: 'pending-application', first_name: 'Номин', last_name: 'Бат', phone: '99112233',
    status: 'pending', choseWork: 'Өмнөх сонголт',
  };
  const otherPending = { id: 'other-pending', first_name: 'Саруул', status: 'pending' };
  const approved = { id: 'approved', first_name: 'Туяа', status: 'active' };
  const writes: unknown[] = [];

  await page.route('**/api/staffs?*', route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('status') === 'active') return route.fulfill({ json: { data: [approved], total: 1 } });
    const data = params.get('page') === '2' ? (application ? [application] : []) : [otherPending];
    return route.fulfill({ json: { data, total: application ? 31 : 30 } });
  });
  await page.route('**/api/staffs/pending-application', route => {
    const method = route.request().method();
    if (method === 'PATCH') {
      const change = route.request().postDataJSON();
      writes.push(change);
      application = { ...application!, ...change };
    }
    if (method === 'DELETE') {
      writes.push(method);
      application = null;
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: application });
  });

  await page.goto('/applications?status=pending');
  await page.getByRole('button', { name: 'Дараах' }).click();
  await page.getByRole('button', { name: 'Засах', exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Анкет засах' });
  await expect(edit.getByLabel('Сонгосон ажил')).toHaveValue('Өмнөх сонголт');
  await edit.getByLabel('Нэр', { exact: true }).fill('Номин-Эрдэнэ');
  await edit.getByRole('button', { name: 'Хадгалах' }).click();
  await expect(page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' })).toBeVisible();
  expect(writes).toEqual([{ first_name: 'Номин-Эрдэнэ' }]);

  await page.getByRole('button', { name: 'Устгах', exact: true }).click();
  const remove = page.getByRole('dialog', { name: 'Анкет устгах' });
  await remove.getByRole('button', { name: 'Цуцлах' }).click();
  await expect(remove).toBeHidden();
  expect(writes).toHaveLength(1);

  await page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' }).click();
  const detail = page.getByRole('dialog', { name: 'Бат Номин-Эрдэнэ' });
  await detail.getByRole('button', { name: 'Устгах', exact: true }).click();
  await remove.getByRole('button', { name: 'Устгах' }).click();
  await expect(detail).toBeHidden();
  await expect(page).toHaveURL(/\/applications\?status=pending$/);
  await expect(page.getByRole('heading', { name: 'Саруул' })).toBeVisible();
  expect(writes).toEqual([{ first_name: 'Номин-Эрдэнэ' }, 'DELETE']);

  await page.getByRole('button', { name: /^Батлагдсан/ }).click();
  await expect(page.getByRole('heading', { name: 'Туяа' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Устгах', exact: true })).toHaveCount(0);
});

test('approved applications can be edited and cancelled from the active list', async ({ page }) => {
  await mockAdmin(page);
  let application: Staff = { id: 'approved', status: 'active', last_name: 'Бат', first_name: 'Номин', phone: '99112233' };
  const writes: unknown[] = [];
  await page.route('**/api/staffs?*', route => {
    const status = new URL(route.request().url()).searchParams.get('status');
    const data = application.status === status ? [application] : [];
    return route.fulfill({ json: { data, total: data.length } });
  });
  await page.route('**/api/staffs/approved', route => {
    if (route.request().method() === 'PATCH') {
      const changes = route.request().postDataJSON();
      writes.push(changes);
      application = { ...application, ...changes };
    }
    return route.fulfill({ json: application });
  });
  await page.route('**/api/staffs/approved/cancel', route => {
    expect(route.request().method()).toBe('PATCH');
    writes.push('cancel');
    application = { ...application, status: 'cancelled' };
    return route.fulfill({ json: application });
  });

  await page.goto('/applications?status=active');
  await page.getByRole('button', { name: 'Засах', exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Анкет засах' });
  await expect(edit.getByLabel('Утас', { exact: true })).toHaveValue('99112233');
  await edit.getByLabel('Нэр', { exact: true }).fill('Номин-Эрдэнэ');
  await edit.getByRole('button', { name: 'Хадгалах' }).click();
  await expect(page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' })).toBeVisible();
  expect(writes).toEqual([{ first_name: 'Номин-Эрдэнэ' }]);

  await page.getByRole('button', { name: 'Цуцлах', exact: true }).click();
  const cancel = page.getByRole('dialog', { name: 'Анкет цуцлах' });
  await cancel.getByRole('button', { name: 'Буцах' }).click();
  await expect(cancel).toBeHidden();
  expect(writes).toHaveLength(1);

  await page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' }).click();
  const detail = page.getByRole('dialog', { name: 'Бат Номин-Эрдэнэ' });
  await detail.getByRole('button', { name: 'Цуцлах', exact: true }).click();
  await cancel.getByRole('button', { name: 'Анкет цуцлах' }).click();
  await expect(detail.getByText('Цуцлагдсан', { exact: true })).toBeVisible();
  await expect(detail.getByRole('button', { name: 'БАТЛАХ' })).toHaveCount(0);
  await detail.getByRole('button', { name: 'Анкет хаах' }).click();
  await expect(page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' })).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Анкет цуцлагдлаа.');
  await expect(page).toHaveURL(/\/applications\?status=active$/);
  expect(writes).toEqual([{ first_name: 'Номин-Эрдэнэ' }, 'cancel']);
});

test('article editor loads once, saves a draft, previews both languages, and publishes', async ({ page }) => {
  const scripts = trackScripts(page);
  const writes = await mockAdmin(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Хийх ажил' })).toBeVisible();
  expect(scripts).not.toContain('/ckeditor.js');
  await page.getByRole('link', { name: 'Шинэ нийтлэл', exact: true }).click();
  const title = page.getByLabel('Гарчиг', { exact: true });
  const editor = page.locator('.ck-editor__editable:visible');
  await expect(editor).toBeVisible();
  await expect(page.locator('.ck-editor__editable')).toHaveCount(1);
  await title.click();
  await page.keyboard.insertText('Туршилтын ноорог');
  await page.getByLabel('Ангилал', { exact: true }).selectOption(categoryId);
  await expect(title).toHaveValue('Туршилтын ноорог');
  await page.getByRole('button', { name: 'Ноорог хадгалах', exact: true }).click();
  await expect(page.getByText('Ноорог хадгалагдлаа.', { exact: true })).toBeVisible();
  expect(writes[0]).toMatchObject({ published: false, content: '' });

  await page.getByRole('button', { name: 'Засах', exact: true }).click();
  await editor.click();
  await page.keyboard.insertText('Нийтлэх агуулга');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await page.getByPlaceholder('Article title...').click();
  await page.keyboard.insertText('English title');
  await editor.click();
  await page.keyboard.insertText('English content');
  await page.getByRole('button', { name: 'Урьдчилж харах', exact: true }).click();
  const preview = page.getByRole('dialog', { name: 'Урьдчилж харах', exact: true });
  const frame = preview.frameLocator('iframe');
  await expect(frame.getByText('English content', { exact: true })).toBeVisible();
  await preview.getByRole('button', { name: 'Монгол', exact: true }).click();
  await expect(frame.getByText('Нийтлэх агуулга', { exact: true })).toBeVisible();
  expect(writes).toHaveLength(1);
  await preview.getByRole('button', { name: 'Урьдчилж харахыг хаах' }).click();
  await page.getByRole('button', { name: 'Нийтлэх', exact: true }).click();
  await expect(page.getByText('Нийтлэл нийтлэгдлээ.', { exact: true })).toBeVisible();
  expect(writes.at(-1)).toMatchObject({
    published: true,
    content: expect.stringContaining('Нийтлэх агуулга'),
    englishTitle: 'English title',
    englishContent: expect.stringContaining('English content'),
  });
  expect(scripts.filter(script => script === '/ckeditor.js')).toHaveLength(1);
});

test('page editor retries a failed script request and still opens the file picker', async ({ page }) => {
  const scripts = trackScripts(page);
  await mockAdmin(page);
  await page.route('**/ckeditor.js', route => route.abort(), { times: 1 });

  await page.goto('/pages/new');
  await expect(page.getByRole('alert')).toHaveText('Агуулга засварлагчийг ачаалж чадсангүй.');
  await page.getByRole('button', { name: 'Дахин оролдох', exact: true }).click();
  await expect(page.locator('.ck-editor__editable:visible')).toBeVisible();
  expect(scripts.filter(script => script === '/ckeditor.js')).toHaveLength(2);
  expect(scripts.some(script => script.includes('/FileManagerGrid-'))).toBe(false);

  await page.getByRole('button', { name: 'Файл менежерээс зураг сонгох', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Файл сонгох' })).toBeVisible();
  await expect.poll(() => scripts.some(script => script.includes('/FileManagerGrid-'))).toBe(true);
});
