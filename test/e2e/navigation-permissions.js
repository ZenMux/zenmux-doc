async (page) => {
  const origin = await page.evaluate(() => location.origin);
  const host = origin === 'https://pre.zenmux.ai' ? origin : 'https://zenmux.ai';
  const endpoint = host + '/api/frontend/public/static-data';
  const menu = host + '/api/frontend/public/navigation';
  const info = url => url.origin === host && url.pathname === '/api/user/info';
  const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
  let flags;
  let type = 'person';
  let userId = 'test';
  let activeAccountId;
  let navigation;
  const account = route => route.fulfill({
    headers,
    json: {
      success: true,
      data: flags ? { userId, accountId: 'account28', activeAccountId, displayName: 'Test', activeAccount: { type }, flags } : null,
    },
  });
  const settings = route => route.fulfill({ headers, json: { success: true, data: {
    showVideo: false, imageStudioGray: 0, showIcons: false,
    navigation: [{ id: 'obsolete', label: 'resources', href: '/obsolete' }],
  } } });
  const sessionMenu = route => route.fulfill({
    headers, json: { success: true, data: navigation ? { accountId: activeAccountId || 'account28', navigation } : null },
  });
  const logout = url => url.origin === host && url.pathname === '/api/user/logout';
  const signOut = route => route.fulfill({ headers, json: { success: true } });
  await page.route(info, account);
  await page.route(endpoint, settings);
  await page.route(menu, sessionMenu);
  await page.route(logout, signOut);
  async function load() {
    await page.setViewportSize({ width: 1440, height: 900 });
    await Promise.all([
      page.waitForResponse(response => info(new URL(response.url()))),
      page.waitForResponse(endpoint),
      page.waitForResponse(menu),
      page.goto(origin + '/docs/guide/quickstart.html'),
    ]);
    await page.locator('.docs-desktop-navigation').waitFor({ state: 'attached' });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await check('[data-navigation-entry="obsolete"]', false);
  }
  async function check(selector, expected) {
    const element = page.locator(selector);
    if (expected) await element.first().waitFor({ state: 'visible' });
    else if (await element.count()) throw new Error('Unexpected menu item: ' + selector);
  }
  async function holdMenu() {
    let pending;
    await page.route(menu, route => { pending = route; }, { times: 1 });
    await Promise.all([
      page.waitForRequest(menu),
      page.waitForResponse(endpoint),
      page.goto(origin + '/docs/guide/quickstart.html'),
    ]);
    await page.locator('.user-avatar-trigger').waitFor();
    return pending;
  }
  const cached = () => page.evaluate(() => Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => key.startsWith('zenmux:docs:navigation:'))
  ));
  try {
    for (const flag of [undefined, false, 'true', true]) {
      flags = flag === undefined ? undefined : { internalMember: flag };
      const internal = flag === true;
      await load();
      await check('[data-navigation-trigger="pricing"]', internal);
      await check('[data-navigation-entry="agents"]', internal);
      await page.locator('[data-navigation-trigger="studio"]').click();
      await check('[data-navigation-entry="studio-chat"]', true);
      for (const id of ['studio-library', 'studio-agents', 'studio-video', 'studio-image']) {
        await check('[data-navigation-entry="' + id + '"]', internal);
      }
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('.docs-mobile-navigation-trigger').click();
      const drawer = page.locator('#docs-navigation-drawer');
      await drawer.locator('summary').first().click();
      await check('#docs-navigation-drawer [data-navigation-entry="studio-library"]', internal);
      if (internal) await drawer.locator('summary').filter({ hasText: 'Pricing' }).click();
      await check('#docs-navigation-drawer [data-navigation-entry="pricing-preview-payg"]', internal);
    }
    type = 'organization';
    await load();
    await page.locator('[data-navigation-trigger="studio"]').click();
    await check('[data-navigation-entry="studio-library"]', true);
    await check('[data-navigation-entry="studio-agents"]', false);

    // Server decisions take precedence even when user/info lacks a flag.
    flags = { friends: true, internalMember: true };
    navigation = [];
    await load();
    await page.locator('.docs-desktop-navigation > *').first().waitFor({ state: 'detached' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.docs-mobile-navigation-trigger').click();
    await page.locator('#docs-navigation-drawer').waitFor();
    await check('.docs-mobile-navigation-group', false);

    flags = {};
    navigation = [{ id: 'custom', label: 'resources', groups: [
      { id: 'special', access: 'friends', items: [{ id: 'new', label: 'models', href: '/models' }] },
    ] }];
    await load();
    await check('[data-navigation-trigger="custom"]', true);
    await check('[data-navigation-trigger="studio"]', false);
    const saved = await cached();
    if (!Object.values(saved).some(value => value.includes('"custom"'))) throw new Error('Menu not cached');
    await page.locator('.user-avatar-trigger').hover();
    await Promise.all([
      page.waitForResponse(response => logout(new URL(response.url()))),
      page.locator('.user-dropdown-item--signout').click(),
    ]);
    await check('[data-navigation-trigger="studio"]', true);
    await check('[data-navigation-trigger="custom"]', false);
    await check('[data-navigation-trigger="pricing"]', false);
    if (JSON.stringify(await cached()) !== JSON.stringify(saved)) throw new Error('Logout removed cache');

    // Same session may use its cache while waiting, but late responses must not revive it.
    const pending = await holdMenu();
    await check('[data-navigation-trigger="custom"]', true);
    await page.locator('.user-avatar-trigger').hover();
    await page.locator('.user-dropdown-item--signout').click();
    await page.locator('.user-avatar-trigger').waitFor({ state: 'detached' });
    await sessionMenu(pending);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await check('[data-navigation-trigger="custom"]', false);
    await check('[data-navigation-trigger="studio"]', true);
    if (JSON.stringify(await cached()) !== JSON.stringify(saved)) throw new Error('Late response updated cache');

    for (const variant of ['user', 'account', 'flags', 'type']) {
      userId = variant === 'user' ? 'otherUser' : 'test';
      activeAccountId = variant === 'account' ? 'otherAccount' : undefined;
      flags = variant === 'flags' ? { friends: true } : {};
      type = variant === 'type' ? 'person' : 'organization';
      const held = await holdMenu();
      await check('[data-navigation-trigger="custom"]', false);
      await check('[data-navigation-trigger="studio"]', true);
      await sessionMenu(held);
      await check('[data-navigation-trigger="custom"]', true);
    }

    // Revalidate on every load and replace stale content as soon as the response arrives.
    const update = await holdMenu();
    await check('[data-navigation-trigger="custom"]', true);
    navigation = [{ id: 'latest', label: 'models', href: '/models' }];
    await sessionMenu(update);
    await check('[data-navigation-entry="latest"]', true);
    await check('[data-navigation-trigger="custom"]', false);
    // A refresh with reordered object properties must not rewrite the cache.
    const unchanged = await holdMenu();
    await check('[data-navigation-entry="latest"]', true);
    await page.evaluate(() => {
      window.navigationWrites = 0;
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key.startsWith('zenmux:docs:navigation:')) window.navigationWrites++;
        return set.call(this, key, value);
      };
    });
    navigation = [{ href: '/models', label: 'models', id: 'latest' }];
    await sessionMenu(unchanged);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    if (await page.evaluate(() => window.navigationWrites)) throw new Error('Rewrote identical menu');

    // Neither a warm cache nor a fast response is safe until /user/info confirms the session.
    let identity;
    await page.route(info, route => { identity = route; }, { times: 1 });
    await Promise.all([
      page.waitForRequest(request => info(new URL(request.url()))),
      page.waitForResponse(menu),
      page.goto(origin + '/docs/guide/quickstart.html'),
    ]);
    await check('[data-navigation-trigger="studio"]', true);
    await check('[data-navigation-entry="latest"]', false);
    await identity.fulfill({ headers, json: { success: false } });
    await page.locator('.login-button .el-button').waitFor();
    await check('[data-navigation-entry="latest"]', false);

    // An old account's response must not replace the current menu or populate its cache.
    const wrong = await holdMenu();
    await check('[data-navigation-entry="latest"]', true);
    await wrong.fulfill({ headers, json: { success: true, data: { accountId: 'otherAccount', navigation } } });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await check('[data-navigation-entry="latest"]', true);
    if (!Object.values(await cached()).some(value => value.includes('"latest"'))) throw new Error('Lost valid cache after account mismatch');

    const unavailable = await holdMenu();
    await check('[data-navigation-entry="latest"]', true);
    await unavailable.fulfill({ headers, json: { success: false } });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await check('[data-navigation-entry="latest"]', true);

    // Server explicitly clearing Settings restores the local menu and invalidates only this key.
    const reset = await holdMenu();
    await check('[data-navigation-entry="latest"]', true);
    await reset.fulfill({ headers, json: { success: true, data: null } });
    await check('[data-navigation-trigger="studio"]', true);
    await check('[data-navigation-entry="latest"]', false);
    const remaining = Object.values(await cached());
    if (remaining.some(value => value.includes('"latest"')) || !remaining.some(value => value.includes('"custom"'))) {
      throw new Error('Unexpected cache keys after reset');
    }
  } finally {
    await page.unroute(logout, signOut);
    await page.unroute(menu, sessionMenu);
    await page.unroute(endpoint, settings);
    await page.unroute(info, account);
  }
}
