/**
 * Script chạy trên MỌI trang: thanh menu, giao diện sáng/tối, ngôn ngữ, đăng xuất.
 */
import { $, $$, APP, api, esc, formatVnd, toast, url } from './ui.js';
import { applyLanguage, getStoredLanguage, initDomLanguage, persistLanguage, watchDomChanges } from '../i18n/domTranslator.js?v=20261205_02';
import { mountSiteNotificationBell } from './notificationCenter.js?v=20261207_01';

// ---------------- Giao diện sáng / tối ----------------
const THEME_KEY = 'bmt24h-theme';
const currentTheme = () => (document.documentElement.classList.contains('light') ? 'light' : 'dark');

function applyTheme(theme) {
  document.documentElement.classList.toggle('light', theme === 'light');
  document.documentElement.style.colorScheme = theme;
  $$('[data-theme-icon]').forEach((icon) => {
    icon.className = `${theme === 'light' ? 'ri-moon-clear-line' : 'ri-sun-line'} text-lg`;
  });
  $$('[data-theme-toggle]').forEach((btn) => {
    const label = theme === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  });
  window.dispatchEvent(new CustomEvent('bmt24h-theme-change', { detail: theme }));
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-theme-toggle]')) return;
  const next = currentTheme() === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* trình duyệt chặn localStorage */
  }
  applyTheme(next);
});
applyTheme(currentTheme());

// ---------------- Ngôn ngữ VI / EN ----------------
let language = getStoredLanguage();

function paintLanguageButtons() {
  $$('[data-lang-group]').forEach((group) => {
    const transparentMode = group.dataset.transparent === '1' && header && header.dataset.mode === 't';
    $$('[data-lang]', group).forEach((btn) => {
      const active = btn.dataset.lang === language;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.remove('bg-white', 'text-foreground-950', 'bg-primary-500', 'text-white', 'text-white/75', 'hover:text-white', 'text-foreground-600', 'hover:text-foreground-950');
      if (active) btn.classList.add(...(transparentMode ? ['bg-white', 'text-foreground-950'] : ['bg-primary-500', 'text-white']));
      else btn.classList.add(...(transparentMode ? ['text-white/75', 'hover:text-white'] : ['text-foreground-600', 'hover:text-foreground-950']));
    });
  });
}

document.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-lang]');
  if (!btn) return;
  language = btn.dataset.lang === 'en' ? 'en' : 'vi';
  persistLanguage(language);
  applyLanguage(language);
  paintLanguageButtons();
});

initDomLanguage();
applyLanguage(language);
watchDomChanges();

// ---------------- Thanh menu ----------------
const header = $('#site-header');

/** Đổi bộ class trong suốt ↔ nền đặc cho mọi phần tử có data-tcls/data-scls */
function setHeaderMode(mode) {
  if (!header || header.dataset.mode === mode) return;
  header.dataset.mode = mode;
  const nodes = [header, ...$$('[data-tcls]', header)];
  nodes.forEach((node) => {
    if (!node.dataset.tcls) return;
    const remove = (mode === 't' ? node.dataset.scls : node.dataset.tcls).split(/\s+/).filter(Boolean);
    const add = (mode === 't' ? node.dataset.tcls : node.dataset.scls).split(/\s+/).filter(Boolean);
    node.classList.remove(...remove);
    node.classList.add(...add);
  });
  paintLanguageButtons();
}

if (header && header.dataset.transparent === '1') {
  header.dataset.mode = 't';
  const onScroll = () => {
    const mobileOpen = !$('#mobile-menu').classList.contains('hidden');
    setHeaderMode(window.scrollY > 24 || mobileOpen ? 's' : 't');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}
paintLanguageButtons();

// Các menu thả xuống trên thanh điều hướng (Ưu đãi, Tiện ích, Giới thiệu) - Hỗ trợ Hover và Click
let navCloseTimer = null;
let activeNavBtn = null;

function closeNavDropdowns() {
  $$('[data-nav-panel]').forEach((p) => p.classList.add('hidden'));
  $$('[data-nav-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  activeNavBtn = null;
}

function openNavDropdown(btn) {
  if (!btn) return;
  const id = btn.dataset.navToggle;
  const panel = document.getElementById(id);
  if (!panel) return;

  clearTimeout(navCloseTimer);

  // Ẩn các panel khác trước khi mở panel hiện tại
  $$('[data-nav-panel]').forEach((p) => {
    if (p !== panel) p.classList.add('hidden');
  });
  $$('[data-nav-toggle]').forEach((b) => {
    if (b !== btn) b.setAttribute('aria-expanded', 'false');
  });

  const rect = btn.getBoundingClientRect();
  const panelWidth = 288;
  const maxLeft = window.innerWidth - panelWidth - 12;
  const left = Math.min(Math.max(12, rect.left + rect.width / 2 - panelWidth / 2), Math.max(12, maxLeft));
  panel.style.top = `${rect.bottom + 6}px`;
  panel.style.left = `${left}px`;
  panel.classList.remove('hidden');
  btn.setAttribute('aria-expanded', 'true');
  activeNavBtn = btn;
}

function scheduleCloseNav(ms = 220) {
  clearTimeout(navCloseTimer);
  navCloseTimer = setTimeout(closeNavDropdowns, ms);
}

// Bắt sự kiện hover cho menu điều hướng
document.addEventListener('mouseover', (event) => {
  const btn = event.target.closest('[data-nav-toggle]');
  if (btn) {
    openNavDropdown(btn);
    return;
  }
  const panel = event.target.closest('[data-nav-panel]');
  if (panel) {
    clearTimeout(navCloseTimer);
    return;
  }
});

document.addEventListener('mouseout', (event) => {
  const btn = event.target.closest('[data-nav-toggle]');
  const panel = event.target.closest('[data-nav-panel]');
  const related = event.relatedTarget;
  if (btn) {
    const id = btn.dataset.navToggle;
    const targetPanel = document.getElementById(id);
    if (btn.contains(related) || (targetPanel && targetPanel.contains(related))) return;
    scheduleCloseNav(200);
  } else if (panel) {
    if (panel.contains(related) || (activeNavBtn && activeNavBtn.contains(related))) return;
    scheduleCloseNav(200);
  }
});

document.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-nav-toggle]');
  if (btn) {
    // Nếu là thẻ liên kết (<a>) có đường dẫn cụ thể, cho phép trình duyệt chuyển trang trực tiếp
    if (btn.tagName === 'A' && btn.getAttribute('href') && !btn.getAttribute('href').startsWith('#')) {
      closeNavDropdowns();
      return;
    }
    event.stopPropagation();
    const id = btn.dataset.navToggle;
    const panel = document.getElementById(id);
    if (!panel) return;
    const isOpen = !panel.classList.contains('hidden');
    if (isOpen) {
      closeNavDropdowns();
    } else {
      openNavDropdown(btn);
    }
    return;
  }
  const openBot = event.target.closest('[data-open-chatbot]');
  if (openBot) {
    event.preventDefault();
    closeNavDropdowns();
    const mm = $('#mobile-menu');
    if (mm && !mm.classList.contains('hidden')) mm.classList.add('hidden');
    window.dispatchEvent(new CustomEvent('bmt24h-open-chatbot'));
    return;
  }
  if (!event.target.closest('[data-nav-panel]') && !event.target.closest('[data-nav-toggle]')) {
    closeNavDropdowns();
  }
});
window.addEventListener('scroll', closeNavDropdowns, { passive: true });
window.addEventListener('resize', closeNavDropdowns);

// Menu tài khoản và các dropdown đơn giản khác (Hỗ trợ cả Hover lẫn Click)
let ddCloseTimer = null;
document.addEventListener('mouseover', (event) => {
  const dd = event.target.closest('[data-dropdown]');
  if (dd) {
    clearTimeout(ddCloseTimer);
    const menu = $('[data-dropdown-menu]', dd);
    const toggle = $('[data-dropdown-toggle]', dd);
    if (menu) menu.classList.remove('hidden');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
  }
});

document.addEventListener('mouseout', (event) => {
  const dd = event.target.closest('[data-dropdown]');
  if (dd) {
    const related = event.relatedTarget;
    if (dd.contains(related)) return;
    clearTimeout(ddCloseTimer);
    ddCloseTimer = setTimeout(() => {
      const menu = $('[data-dropdown-menu]', dd);
      const toggle = $('[data-dropdown-toggle]', dd);
      if (menu) menu.classList.add('hidden');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }, 200);
  }
});

document.addEventListener('click', (event) => {
  const toggle = event.target.closest('[data-dropdown-toggle]');
  $$('[data-dropdown]').forEach((dd) => {
    const menu = $('[data-dropdown-menu]', dd);
    if (toggle && dd.contains(toggle)) {
      const open = menu.classList.toggle('hidden') === false;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    } else if (!dd.contains(event.target)) {
      menu.classList.add('hidden');
    }
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  closeNavDropdowns();
  $$('[data-dropdown-menu]').forEach((menu) => menu.classList.add('hidden'));
});

// Menu di động
const mobileBtn = $('[data-mobile-toggle]');
if (mobileBtn) {
  const closeMobileMenuOnDesktop = () => {
    if (window.innerWidth < 1240) return;
    const menu = $('#mobile-menu');
    if (menu && !menu.classList.contains('hidden')) {
      menu.classList.add('hidden');
      mobileBtn.setAttribute('aria-expanded', 'false');
      const icon = mobileBtn.querySelector('i');
      if (icon) icon.className = 'ri-menu-line text-2xl';
      if (header && header.dataset.transparent === '1') setHeaderMode(window.scrollY > 24 ? 's' : 't');
    }
  };
  window.addEventListener('resize', closeMobileMenuOnDesktop);
  mobileBtn.addEventListener('click', () => {
    const menu = $('#mobile-menu');
    const open = menu.classList.toggle('hidden') === false;
    mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileBtn.querySelector('i').className = open ? 'ri-close-line text-2xl' : 'ri-menu-line text-2xl';
    if (header && header.dataset.transparent === '1') setHeaderMode(open || window.scrollY > 24 ? 's' : 't');
  });
}

// Đăng xuất
document.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-logout]');
  if (!btn) return;
  btn.disabled = true;
  btn.lastChild.textContent = 'Đang đăng xuất...';
  try {
    // Đóng cửa sổ chat và làm sạch phiên chat của khách vãng lai khi đăng xuất
    localStorage.removeItem('bmt24h_chatbot_sessions_guest');
    localStorage.removeItem('bmt24h_chatbot_active_guest');
    localStorage.removeItem('bmt24h_chatbot_open_guest');
    Object.keys(localStorage).forEach((k) => {
      if (k.includes('_open')) localStorage.removeItem(k);
    });
  } catch (e) { }
  try {
    await api('auth', 'logout', {});
  } catch {
    /* vẫn đưa về trang chủ */
  }
  window.location.href = url('/');
});

// Nút "Quay lại"
document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-back]')) return;
  if (window.history.length > 1) window.history.back();
  else window.location.href = url('/');
});

// Thông báo quyền truy cập: tự đóng sau 11 giây và xóa tham số khỏi URL
const notice = $('#access-notice');
if (notice) {
  const params = new URLSearchParams(window.location.search);
  params.delete('thong-bao');
  params.delete('vai-tro');
  const qs = params.toString();
  window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
  const close = () => notice.remove();
  $('[data-close-notice]', notice).addEventListener('click', close);
  setTimeout(close, 11000);
}

// Cập nhật số sân yêu thích trên menu khi người dùng bấm tim
window.addEventListener('bmt24h-favorites', (event) => {
  const favs = Array.isArray(event.detail) ? event.detail : [];
  if (APP.user) APP.user.favorites = favs;
  const count = favs.length;
  $$('[data-fav-count]').forEach((badge) => {
    badge.textContent = count > 9 ? '9+' : `${count}`;
    badge.classList.toggle('hidden', count === 0);
    badge.classList.toggle('flex', count > 0);
  });
});

function mountSiteFavoritesPopover() {
  const panel = document.getElementById('site-fav-panel');
  const toggles = $$('[data-fav-toggle]');
  if (!panel || !toggles.length) return;

  const ui = { open: false, pinned: false, hoverTimer: 0, loading: false };

  function positionPanel(anchorEl) {
    if (window.innerWidth < 640) {
      panel.style.left = '12px';
      panel.style.right = '12px';
      panel.style.top = '72px';
      return;
    }
    const visibleAnchor = anchorEl && anchorEl.offsetParent !== null
      ? anchorEl
      : toggles.find((b) => b.offsetParent !== null) || toggles[0];
    const rect = visibleAnchor ? visibleAnchor.getBoundingClientRect() : null;
    if (rect) {
      const rightOffset = Math.max(12, window.innerWidth - rect.right);
      panel.style.left = 'auto';
      panel.style.right = `${rightOffset}px`;
      panel.style.top = `${Math.round(rect.bottom + 8)}px`;
    }
  }

  function renderPanel() {
    const favSlugs = (APP.user && Array.isArray(APP.user.favorites)) ? APP.user.favorites : [];
    const list = Array.isArray(APP.favoriteCourts)
      ? APP.favoriteCourts.filter((c) => favSlugs.includes(c.slug))
      : [];

    let bodyHtml = '';
    if (!APP.user) {
      const loginHref = url('/dang-nhap?redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
      bodyHtml = `
        <div class="p-5 text-center">
          <span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-50 text-accent-600"><i class="ri-heart-3-line text-xl" aria-hidden="true"></i></span>
          <p class="mt-3 text-sm font-semibold text-foreground-900">Lưu những sân bạn yêu thích</p>
          <p class="mt-1 text-xs leading-relaxed text-foreground-500">Đăng nhập để lưu sân hay chơi và đặt lại nhanh chóng chỉ với 1 lần chạm.</p>
          <div class="mt-4 flex items-center justify-center gap-2">
            <a href="${loginHref}" class="inline-flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600">Đăng nhập</a>
            <a href="${url('/tim-san')}" class="inline-flex items-center gap-1.5 rounded-md border border-background-300 bg-white px-3.5 py-2 text-xs font-semibold text-foreground-800 transition-colors hover:border-primary-400">Khám phá sân</a>
          </div>
        </div>`;
    } else if (ui.loading && !list.length) {
      bodyHtml = '<div class="flex items-center justify-center gap-2 p-6 text-xs text-foreground-500"><i class="ri-loader-4-line animate-spin text-base text-primary-600" aria-hidden="true"></i>Đang tải danh sách sân yêu thích...</div>';
    } else if (!list.length) {
      bodyHtml = `
        <div class="p-5 text-center">
          <span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-50 text-accent-600"><i class="ri-heart-3-line text-xl" aria-hidden="true"></i></span>
          <p class="mt-3 text-sm font-semibold text-foreground-900">Chưa có sân yêu thích nào</p>
          <p class="mt-1 text-xs leading-relaxed text-foreground-500">Bấm biểu tượng trái tim trên thẻ sân để lưu lại và đặt nhanh lần sau.</p>
          <a href="${url('/tim-san')}" class="mt-3 inline-flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-600"><i class="ri-search-line" aria-hidden="true"></i>Tìm sân ngay</a>
        </div>`;
    } else {
      bodyHtml = `<div class="max-h-[340px] divide-y divide-background-200 overflow-y-auto">${list.map((c) => `
        <div class="flex items-center gap-3 p-3 transition-colors hover:bg-background-100/70">
          <a href="${url(`/san/${encodeURIComponent(c.slug)}`)}" class="h-14 w-16 shrink-0 overflow-hidden rounded-md bg-background-200">
            <img src="${esc(c.image || '')}" alt="${esc(c.name)}" class="h-full w-full object-cover object-top">
          </a>
          <div class="min-w-0 flex-1">
            <a href="${url(`/san/${encodeURIComponent(c.slug)}`)}" class="block truncate text-xs font-bold text-foreground-950 hover:text-primary-600">${esc(c.name)}</a>
            <p class="mt-0.5 truncate text-[11px] text-foreground-500">${esc(c.area || c.address || '')}</p>
            <p class="mt-0.5 text-[11px] font-semibold text-primary-600">${formatVnd(c.pricePerHour || 0)}<span class="font-normal text-foreground-500">/giờ</span></p>
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            <a href="${url(`/dat-san/${encodeURIComponent(c.slug)}`)}" class="whitespace-nowrap rounded-md bg-primary-500 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-primary-600">Đặt ngay</a>
            <button type="button" data-fav-panel-remove="${esc(c.slug)}" title="Bỏ yêu thích" aria-label="Bỏ ${esc(c.name)} khỏi yêu thích" class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-background-300 bg-white text-accent-600 transition-colors hover:border-accent-400 hover:bg-accent-50">
              <i class="ri-heart-3-fill text-xs" aria-hidden="true"></i>
            </button>
          </div>
        </div>`).join('')}</div>`;
    }

    const totalText = APP.user ? `${favSlugs.length} sân đã lưu` : 'Lưu sân để đặt nhanh';
    panel.innerHTML = `
      <div class="flex items-center justify-between gap-2 border-b border-background-200 bg-background-100 px-4 py-3">
        <div class="min-w-0">
          <p class="flex items-center gap-1.5 font-heading text-sm font-bold text-foreground-950">
            <i class="ri-heart-3-fill text-accent-600" aria-hidden="true"></i>Sân yêu thích
          </p>
          <p class="mt-0.5 text-[11px] text-foreground-500">${esc(totalText)}</p>
        </div>
        <a href="${url('/tai-khoan?tab=favorites')}" class="whitespace-nowrap text-xs font-semibold text-primary-600 hover:underline">Xem tất cả</a>
      </div>
      ${bodyHtml}
      <div class="border-t border-background-200 bg-background-100 px-4 py-2.5 text-center">
        <a href="${url('/tai-khoan?tab=favorites')}" class="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline">Quản lý danh sách sân yêu thích <i class="ri-arrow-right-line" aria-hidden="true"></i></a>
      </div>`;
  }

  async function ensureLoaded() {
    const favSlugs = (APP.user && Array.isArray(APP.user.favorites)) ? APP.user.favorites : [];
    if (!APP.user || !favSlugs.length) return;
    const loadedSlugs = new Set((APP.favoriteCourts || []).map((c) => c.slug));
    const missing = favSlugs.some((slug) => !loadedSlugs.has(slug));
    if (!missing || ui.loading) return;
    ui.loading = true;
    renderPanel();
    try {
      const courts = await api('account', 'favorites', {}, 'GET');
      if (Array.isArray(courts)) APP.favoriteCourts = courts;
    } catch {}
    ui.loading = false;
    if (ui.open) renderPanel();
  }

  function setOpen(open, anchorEl) {
    ui.open = Boolean(open);
    if (ui.open) {
      window.dispatchEvent(new CustomEvent('bmt24h-close-header-popovers', { detail: { except: 'fav' } }));
      renderPanel();
      positionPanel(anchorEl);
      ensureLoaded();
    }
    panel.classList.toggle('hidden', !ui.open);
    toggles.forEach((b) => b.setAttribute('aria-expanded', ui.open ? 'true' : 'false'));
  }

  toggles.forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      if (window.innerWidth < 1024) return;
      clearTimeout(ui.hoverTimer);
      setOpen(true, btn);
    });
    btn.addEventListener('mouseleave', () => {
      if (window.innerWidth < 1024 || ui.pinned) return;
      ui.hoverTimer = setTimeout(() => setOpen(false), 200);
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !ui.open || !ui.pinned;
      ui.pinned = willOpen;
      setOpen(willOpen, btn);
    });
  });

  panel.addEventListener('mouseenter', () => clearTimeout(ui.hoverTimer));
  panel.addEventListener('mouseleave', () => {
    if (window.innerWidth < 1024 || ui.pinned) return;
    ui.hoverTimer = setTimeout(() => setOpen(false), 200);
  });

  panel.addEventListener('click', async (e) => {
    const removeBtn = e.target.closest('[data-fav-panel-remove]');
    if (!removeBtn) return;
    e.preventDefault();
    e.stopPropagation();
    const slug = removeBtn.dataset.favPanelRemove;
    removeBtn.disabled = true;
    try {
      const res = await api('account', 'toggle_favorite', { slug });
      const favs = res.favorites || [];
      if (APP.user) APP.user.favorites = favs;
      if (Array.isArray(res.favoriteCourts)) APP.favoriteCourts = res.favoriteCourts;
      window.dispatchEvent(new CustomEvent('bmt24h-favorites', { detail: favs }));
      toast('Đã bỏ khỏi sân yêu thích', 'info');
      renderPanel();
    } catch {
      removeBtn.disabled = false;
      toast('Chưa bỏ lưu được, vui lòng thử lại.', 'error');
    }
  });

  document.addEventListener('click', (e) => {
    if (!ui.open) return;
    if (panel.contains(e.target) || e.target.closest('[data-fav-toggle]')) return;
    ui.pinned = false;
    setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.open) {
      ui.pinned = false;
      setOpen(false);
    }
  });
  window.addEventListener('resize', () => ui.open && positionPanel(null));
  window.addEventListener('bmt24h-favorites', () => {
    if (ui.open) renderPanel();
  });
  window.addEventListener('bmt24h-close-header-popovers', (e) => {
    if (e.detail?.except !== 'fav' && ui.open) {
      ui.pinned = false;
      setOpen(false);
    }
  });
}

// Ghi nhớ trang nội bộ xem dở (để sau khi đăng nhập quay lại đúng trang này)
try {
  const curPath = window.location.pathname;
  const authRoutes = ['/dang-nhap', '/dang-ky', '/dang-ky-chu-san', '/quen-mat-khau', '/dat-lai-mat-khau', '/dang-xuat'];
  if (!authRoutes.some((r) => curPath.includes(r))) {
    const base = APP.base || '';
    let relPath = window.location.pathname;
    if (base && relPath.startsWith(base)) {
      relPath = relPath.slice(base.length);
      if (!relPath.startsWith('/')) relPath = '/' + relPath;
    }
    const fullPrev = (relPath || '/') + (window.location.search || '');
    if (fullPrev && fullPrev !== '/') {
      sessionStorage.setItem('bmt24h_auth_return_url', fullPrev);
    }
  }
} catch (e) { }

// Đồng bộ chiều cao thanh Ghost Login (khi quản trị viên đang giả lập tài khoản)
const ghostBanner = document.getElementById('ghost-login-banner');
if (ghostBanner) {
  const syncGhostH = () => {
    const h = ghostBanner.offsetHeight || 44;
    document.documentElement.style.setProperty('--ghost-banner-height', `${h}px`);
    const siteH = document.getElementById('site-header');
    if (siteH) siteH.style.top = `${h}px`;
    const sidebars = document.querySelectorAll('#owner-sidebar');
    sidebars.forEach((sb) => { sb.style.top = `${h}px`; });
  };
  syncGhostH();
  window.addEventListener('resize', syncGhostH);
}

mountSiteNotificationBell();
mountSiteFavoritesPopover();

// ---------------- Nút về đầu trang (kèm vòng tiến độ cuộn) ----------------
function mountBackToTop() {
  if (document.getElementById('bmt-back-to-top')) return;
  const r = 20;
  const circ = 2 * Math.PI * r;
  const btn = document.createElement('button');
  btn.id = 'bmt-back-to-top';
  btn.type = 'button';
  btn.className = 'bmt-back-top';
  btn.setAttribute('data-back-top', '');
  btn.setAttribute('aria-label', 'Lên đầu trang');
  btn.title = 'Lên đầu trang';
  btn.innerHTML = `
    <svg class="bmt-back-top-ring" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-width="2"></circle>
      <circle class="bmt-back-top-arc" cx="22" cy="22" r="${r}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}"></circle>
    </svg>
    <i class="ri-arrow-up-line relative z-10 text-lg leading-none" aria-hidden="true"></i>
  `;
  document.body.appendChild(btn);

  const arc = btn.querySelector('.bmt-back-top-arc');
  let rafId = 0;
  const syncScrollState = () => {
    rafId = 0;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    btn.classList.toggle('is-visible', y > 260 && maxScroll > 200);
    if (arc) {
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      arc.style.strokeDashoffset = (circ * (1 - ratio)).toFixed(2);
    }
  };
  const onScroll = () => {
    if (!rafId) rafId = window.requestAnimationFrame(syncScrollState);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  syncScrollState();

  const scrollToTop = () => {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-back-top], [data-scroll-top]')) scrollToTop();
  });
}

mountBackToTop();

export { toast };
