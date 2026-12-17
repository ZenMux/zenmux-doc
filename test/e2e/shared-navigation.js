async (page) => {
  const origin = await page.evaluate(() => location.origin);
  const host = origin === 'https://pre.zenmux.ai' ? origin : 'https://zenmux.ai';
  const endpoint = host + '/api/frontend/public/navigation';
  const staticData = host + '/api/frontend/public/static-data';
  const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
  const navigation = [
    { id: 'start', label: { 'en-US': 'Start Here', 'zh-CN': '从这里开始' }, href: '/models' },
    {
      id: 'custom', label: 'resources',
      groups: [{
        id: 'links', title: 'developers',
        items: [
          { id: 'read', label: 'quickstart', description: { 'en-US': 'Read first' }, href: '/docs/guide/quickstart.html', icon: 'docs' },
          { id: 'video', label: 'video', access: 'video', href: '/platform/video', badge: 'Beta' },
        ],
      }],
    },
  ];
  let requests = 0;
  let payload = navigation;
  const handler = route => {
    requests++;
    if (!payload) return route.abort();
    return route.fulfill({
      headers,
      json: { success: true, data: { accountId: null, navigation: payload } },
    });
  };
  function assert(condition, message) { if (!condition) throw new Error(message); }
  const info = url => url.origin === host && url.pathname === '/api/user/info';
  const guest = route => route.fulfill({
    headers,
    json: { success: true, data: null },
  });
  const settings = route => route.fulfill({ headers, json: { success: true, data: { showVideo: false } } });
  await page.route(info, guest);
  await page.route(endpoint, handler);
  await page.route(staticData, settings);
  try {
    for (const zh of [false, true]) {
      const prefix = zh ? '/docs/zh' : '/docs';
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(origin + prefix + '/guide/quickstart.html');
      const start = page.locator('.docs-desktop-navigation [data-navigation-entry="start"]');
      await start.waitFor();
      assert(await start.innerText() === (zh ? '从这里开始' : 'Start Here'), 'Wrong localized label');
      assert(await start.getAttribute('href') === 'https://zenmux.ai/models', 'Wrong main site URL');
      await page.locator('[data-navigation-trigger="custom"]').click();
      const read = page.locator('[data-navigation-entry="read"]');
      assert(await read.getAttribute('href') === prefix + '/guide/quickstart.html', 'Wrong localized docs URL');
      assert((await read.innerText()).includes('Read first'), 'Missing English fallback');
      await page.locator('[data-navigation-entry="video"]').waitFor();
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('.docs-mobile-navigation-trigger').click();
      const drawer = page.locator('#docs-navigation-drawer');
      await drawer.locator('summary').click();
      await drawer.locator('[data-navigation-entry="video"]').waitFor();
    }
    assert(requests === 2, 'Expected one request per page load');
    const guestKey = 'zenmux:docs:navigation:v1:guest';
    const readGuest = () => page.evaluate(key => localStorage.getItem(key), guestKey);
    const saved = await readGuest();
    assert(saved && JSON.parse(saved).navigation[0].id === 'start', 'Guest menu missing from localStorage');
    for (const bad of [[{ ...navigation[0], href: 'javascript:alert(1)' }], null]) {
      payload = bad;
      await page.setViewportSize({ width: 1440, height: 900 });
      await Promise.all([
        page.waitForEvent(payload ? 'response' : 'requestfailed', req => req.url() === endpoint),
        page.goto(origin + '/docs/guide/quickstart.html'),
      ]);
      await page.locator('[data-navigation-trigger="custom"]').waitFor();
      assert(await readGuest() === saved, 'Invalid refresh replaced the guest menu');
    }
    // Another page on the same origin can refresh this guest's menu.
    const peer = await page.context().newPage();
    try {
      const peerURL = origin + '/docs/nav-cache-test.html';
      await peer.route(peerURL, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
      await peer.goto(peerURL);
      await peer.evaluate(key => localStorage.setItem(key, JSON.stringify({
        navigation: [{ id: 'synced', label: 'models', href: '/models' }],
      })), guestKey);
      await page.locator('[data-navigation-entry="synced"]').waitFor();
      assert(!await page.locator('[data-navigation-trigger="custom"]').count(), 'Outdated menu still visible');
    } finally {
      await peer.close();
    }
    await page.evaluate(key => localStorage.setItem(key, '{broken'), guestKey);
    await Promise.all([
      page.waitForEvent('requestfailed', req => req.url() === endpoint),
      page.goto(origin + '/docs/guide/quickstart.html'),
    ]);
    await page.locator('[data-navigation-trigger="studio"]').click();
    await page.locator('[data-navigation-entry="studio-chat"]').waitFor();
    assert(await page.locator('[data-navigation-entry="studio-library"]').count() === 0, 'Internal fallback link exposed');
    await page.evaluate(key => localStorage.removeItem(key), guestKey);
  } finally {
    await page.unroute(staticData, settings);
    await page.unroute(endpoint, handler);
    await page.unroute(info, guest);
  }
}
