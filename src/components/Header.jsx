import { Link, NavLink } from 'react-router-dom';

export default function Header({ onSettings }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="WordNest 首页">
          <span className="brand-mark" aria-hidden="true">W</span>
          <span>
            <strong>WordNest</strong>
            <small>把单词，慢慢记牢</small>
          </span>
        </Link>
        <nav className="header-nav" aria-label="主导航">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>首页</NavLink>
          <NavLink to="/stats" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>数据</NavLink>
        </nav>
        <button type="button" className="button button-ghost settings-button" onClick={onSettings} aria-label="打开发音与播放设置">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 8.96 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.6 8.96a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15.04 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.25.6.84 1 1.51 1H21v4h-.08c-.67 0-1.26.4-1.52 1Z" /></svg><span>设置</span>
        </button>
      </div>
    </header>
  );
}
