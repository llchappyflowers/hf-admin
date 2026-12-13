# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: admin-loading.spec.ts >> dashboard loads the order view only when it is opened
- Location: tests/admin-loading.spec.ts:70:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'Хийх ажил' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'Хийх ажил' }) with timeout 5000ms
  - waiting for getByRole('heading', { name: 'Хийх ажил' })

```

```yaml
- img "logo"
- heading "Happy Flowers LLC" [level=1]
- paragraph: Системийн удирдлагын портал
- text: Имэйл эсвэл утасны дугаар
- textbox "example@mail.com эсвэл 99112233"
- text: Нууц үг
- textbox "••••••••"
- button
- button "Нэвтрэх"
- paragraph: © 2026 Happy Flowers LLC. Бүх эрх хуулиар хамгаалагдсан.
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | import type { Page } from '@playwright/test';
  3   | import type { Article, Staff } from '../src/types';
  4   | 
  5   | const articleId = '30000000-0000-0000-0000-000000000001';
  6   | const categoryId = '20000000-0000-0000-0000-000000000001';
  7   | const timestamp = '2026-11-26T01:00:00Z';
  8   | 
  9   | function trackScripts(page: Page) {
  10  |   const scripts: string[] = [];
  11  |   page.on('request', request => {
  12  |     if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  13  |   });
  14  |   return scripts;
  15  | }
  16  | 
  17  | async function mockAdmin(page: Page) {
  18  |   const profile = { uid: 'admin-id', role: 'admin', name: 'Туршилтын админ', email: 'admin@example.test' };
  19  |   const writes: Array<Partial<Article>> = [];
  20  |   let article: Partial<Article> | undefined;
  21  | 
  22  |   await page.addInitScript(() => {
  23  |     if (window.top !== window) return;
  24  |     localStorage.setItem('sb-cms-db-auth-token', JSON.stringify({
  25  |       access_token: 'local-test-token',
  26  |       refresh_token: 'local-test-refresh',
  27  |       expires_at: Math.floor(Date.now() / 1000) + 3600,
  28  |       user: { id: 'admin-id' },
  29  |     }));
  30  |   });
  31  |   await page.route('**/api/**', async route => {
  32  |     const pathname = new URL(route.request().url()).pathname;
  33  |     const method = route.request().method();
  34  | 
  35  |     if (pathname === '/api/auth/me') return route.fulfill({ json: profile });
  36  |     if (pathname === '/api/orders') {
  37  |       return route.fulfill({ json: { data: [{ id: 'order-id', firstName: 'Номин', status: 'active' }], total: 1 } });
  38  |     }
  39  |     if (pathname === '/api/staffs') return route.fulfill({ json: { data: [], total: 0 } });
  40  |     if (pathname === '/api/categories') {
  41  |       return route.fulfill({ json: [{ id: categoryId, name: 'Мэдээ', slug: 'news', createdAt: timestamp }] });
  42  |     }
  43  |     if (pathname === '/api/articles' || pathname === `/api/articles/${articleId}`) {
  44  |       if (method === 'GET') {
  45  |         return route.fulfill({ json: pathname.endsWith(articleId) ? article : { data: article ? [article] : [], total: Number(Boolean(article)) } });
  46  |       }
  47  |       const change = route.request().postDataJSON() as Partial<Article>;
  48  |       writes.push(change);
  49  |       article = { ...article, ...change, id: articleId, authorId: profile.uid, createdAt: timestamp, updatedAt: timestamp };
  50  |       return route.fulfill({ json: article, status: method === 'POST' ? 201 : 200 });
  51  |     }
  52  |     return route.fulfill({ json: [] });
  53  |   });
  54  | 
  55  |   return writes;
  56  | }
  57  | 
  58  | test.beforeEach(async ({ context }) => {
  59  |   await context.route('https://fonts.googleapis.com/**', route => route.abort());
  60  | });
  61  | 
  62  | test('login redirects from a protected editor without loading the editor', async ({ page }) => {
  63  |   const scripts = trackScripts(page);
  64  |   await page.goto('/articles/new');
  65  |   await expect(page).toHaveURL(/\/login$/);
  66  |   expect(scripts).not.toContain('/ckeditor.js');
  67  |   expect(scripts.some(script => /\/ArticleFormView-/.test(script))).toBe(false);
  68  | });
  69  | 
  70  | test('dashboard loads the order view only when it is opened', async ({ page }) => {
  71  |   const scripts = trackScripts(page);
  72  |   await mockAdmin(page);
  73  |   await page.goto('/dashboard');
> 74  |   await expect(page.getByRole('heading', { name: 'Хийх ажил' })).toBeVisible();
      |                                                                  ^ Error: expect(locator).toBeVisible() failed
  75  |   expect(scripts).not.toContain('/ckeditor.js');
  76  |   for (const chunk of ['OrdersViewWrapper', 'FileManagerGrid', 'ArticleFormView', 'PageFormView']) {
  77  |     expect(scripts.some(script => script.includes(`/${chunk}-`))).toBe(false);
  78  |   }
  79  | 
  80  |   await page.getByRole('link', { name: 'Захиалга', exact: true }).click();
  81  |   await expect(page.getByRole('heading', { name: 'Захиалга', exact: true })).toBeVisible();
  82  |   await expect(page.getByRole('cell', { name: 'Номин', exact: true })).toBeVisible();
  83  |   expect(scripts.some(script => script.includes('/OrdersViewWrapper-'))).toBe(true);
  84  |   expect(scripts).not.toContain('/ckeditor.js');
  85  | });
  86  | 
  87  | test('pending applications can be edited and deleted, returning to the last populated page', async ({ page }) => {
  88  |   await mockAdmin(page);
  89  |   let application: Staff | null = {
  90  |     id: 'pending-application', first_name: 'Номин', last_name: 'Бат', phone: '99112233',
  91  |     status: 'pending', choseWork: 'Өмнөх сонголт',
  92  |   };
  93  |   const otherPending = { id: 'other-pending', first_name: 'Саруул', status: 'pending' };
  94  |   const approved = { id: 'approved', first_name: 'Туяа', status: 'active' };
  95  |   const writes: unknown[] = [];
  96  | 
  97  |   await page.route('**/api/staffs?*', route => {
  98  |     const params = new URL(route.request().url()).searchParams;
  99  |     if (params.get('status') === 'active') return route.fulfill({ json: { data: [approved], total: 1 } });
  100 |     const data = params.get('page') === '2' ? (application ? [application] : []) : [otherPending];
  101 |     return route.fulfill({ json: { data, total: application ? 31 : 30 } });
  102 |   });
  103 |   await page.route('**/api/staffs/pending-application', route => {
  104 |     const method = route.request().method();
  105 |     if (method === 'PATCH') {
  106 |       const change = route.request().postDataJSON();
  107 |       writes.push(change);
  108 |       application = { ...application!, ...change };
  109 |     }
  110 |     if (method === 'DELETE') {
  111 |       writes.push(method);
  112 |       application = null;
  113 |       return route.fulfill({ status: 204 });
  114 |     }
  115 |     return route.fulfill({ json: application });
  116 |   });
  117 | 
  118 |   await page.goto('/applications?status=pending');
  119 |   await page.getByRole('button', { name: 'Дараах' }).click();
  120 |   await page.getByRole('button', { name: 'Засах', exact: true }).click();
  121 |   const edit = page.getByRole('dialog', { name: 'Анкет засах' });
  122 |   await expect(edit.getByLabel('Сонгосон ажил')).toHaveValue('Өмнөх сонголт');
  123 |   await edit.getByLabel('Нэр', { exact: true }).fill('Номин-Эрдэнэ');
  124 |   await edit.getByRole('button', { name: 'Хадгалах' }).click();
  125 |   await expect(page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' })).toBeVisible();
  126 |   expect(writes).toEqual([{ first_name: 'Номин-Эрдэнэ' }]);
  127 | 
  128 |   await page.getByRole('button', { name: 'Устгах', exact: true }).click();
  129 |   const remove = page.getByRole('dialog', { name: 'Анкет устгах' });
  130 |   await remove.getByRole('button', { name: 'Цуцлах' }).click();
  131 |   await expect(remove).toBeHidden();
  132 |   expect(writes).toHaveLength(1);
  133 | 
  134 |   await page.getByRole('heading', { name: 'Бат Номин-Эрдэнэ' }).click();
  135 |   const detail = page.getByRole('dialog', { name: 'Бат Номин-Эрдэнэ' });
  136 |   await detail.getByRole('button', { name: 'Устгах', exact: true }).click();
  137 |   await remove.getByRole('button', { name: 'Устгах' }).click();
  138 |   await expect(detail).toBeHidden();
  139 |   await expect(page).toHaveURL(/\/applications\?status=pending$/);
  140 |   await expect(page.getByRole('heading', { name: 'Саруул' })).toBeVisible();
  141 |   expect(writes).toEqual([{ first_name: 'Номин-Эрдэнэ' }, 'DELETE']);
  142 | 
  143 |   await page.getByRole('button', { name: /^Батлагдсан/ }).click();
  144 |   await expect(page.getByRole('heading', { name: 'Туяа' })).toBeVisible();
  145 |   await expect(page.getByRole('button', { name: 'Устгах', exact: true })).toHaveCount(0);
  146 | });
  147 | 
  148 | test('approved applications can be edited and cancelled from the active list', async ({ page }) => {
  149 |   await mockAdmin(page);
  150 |   let application: Staff = { id: 'approved', status: 'active', last_name: 'Бат', first_name: 'Номин', phone: '99112233' };
  151 |   const writes: unknown[] = [];
  152 |   await page.route('**/api/staffs?*', route => {
  153 |     const status = new URL(route.request().url()).searchParams.get('status');
  154 |     const data = application.status === status ? [application] : [];
  155 |     return route.fulfill({ json: { data, total: data.length } });
  156 |   });
  157 |   await page.route('**/api/staffs/approved', route => {
  158 |     if (route.request().method() === 'PATCH') {
  159 |       const changes = route.request().postDataJSON();
  160 |       writes.push(changes);
  161 |       application = { ...application, ...changes };
  162 |     }
  163 |     return route.fulfill({ json: application });
  164 |   });
  165 |   await page.route('**/api/staffs/approved/cancel', route => {
  166 |     expect(route.request().method()).toBe('PATCH');
  167 |     writes.push('cancel');
  168 |     application = { ...application, status: 'cancelled' };
  169 |     return route.fulfill({ json: application });
  170 |   });
  171 | 
  172 |   await page.goto('/applications?status=active');
  173 |   await page.getByRole('button', { name: 'Засах', exact: true }).click();
  174 |   const edit = page.getByRole('dialog', { name: 'Анкет засах' });
```