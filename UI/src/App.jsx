import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api, signIn, signOut } from "./api.js";

const nav = [
  ["overview", "Overview", "◫"],
  ["discover", "Discover games", "⌕"],
  ["library", "My library", "▤"],
  ["recommendations", "For you", "✦"],
];
const statuses = ["Wishlist", "Playing", "Completed", "On Hold", "Dropped"];
const initials = (user) => (user?.Username || "G").trim().slice(0, 1).toUpperCase();

function Brand() {
  return <div className="brand-lockup">
    <div className="brand-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10.2 10.3h11.6a5 5 0 0 1 4.8 3.6l1.5 5.3a2.9 2.9 0 0 1-4.5 3.1l-3-2.1h-6.9l-3 2.1a2.9 2.9 0 0 1-4.5-3.1l1.5-5.3a5 5 0 0 1 4.5-3.6Z"/><path d="M12 13.7v4.1m-2-2h4m7-1.1h.1m2.5 2.4h.1"/></svg></div>
    <span>savepoint<span className="brand-dot">.</span></span>
  </div>;
}

function AuthScreen({ onLogin, busy, notice, clearNotice }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "user" });
  const registering = mode === "register";
  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  return <main className="auth-page">
    <div className="auth-art">
      <Brand />
      <div className="auth-art-copy">
        <p className="eyebrow">YOUR PERSONAL GAME SPACE</p>
        <h1>Find your<br/><em>next favorite.</em></h1>
        <p>Keep your library close. Discover games that feel like you.</p>
      </div>
      <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
      <div className="art-card"><span className="art-card-kicker">YOUR NEXT CHAPTER</span><span className="art-card-game">A library<br/>that gets you.</span><span className="art-card-spark">✳</span></div>
      <div className="auth-art-foot"><span>TRACK · DISCOVER · PLAY</span><span>01 / 03</span></div>
    </div>
    <section className="auth-panel">
      <div className="auth-mobile-brand"><Brand /></div>
      <div className="auth-form-wrap">
        <p className="eyebrow">{registering ? "START YOUR COLLECTION" : "WELCOME BACK"}</p>
        <h2>{registering ? "Create your account" : "Sign in to Savepoint"}</h2>
        <p className="auth-intro">{registering ? "Your games, your taste, all in one place." : "Pick up right where you left off."}</p>
        {notice && <Notice notice={notice} onClose={clearNotice} />}
        <form onSubmit={(event) => { event.preventDefault(); onLogin(form, registering); }}>
          {registering && <Field label="Username"><input autoComplete="username" required maxLength="50" value={form.username} onChange={change("username")} placeholder="How should we call you?"/></Field>}
          <Field label="Email"><input type="email" autoComplete="email" required value={form.email} onChange={change("email")} placeholder="you@example.com"/></Field>
          <Field label="Password"><PasswordInput value={form.password} onChange={change("password")} autoComplete={registering ? "new-password" : "current-password"} required minLength={registering ? 8 : undefined} maxLength={128} placeholder={registering ? "At least 8 characters" : "Enter your password"}/></Field>
          {registering && <div className="account-type-field"><span className="field-label">Choose your account type</span><div className="role-picker" role="group" aria-label="Account type">
            <button type="button" className={`role-option ${form.role === "user" ? "selected" : ""}`} aria-pressed={form.role === "user"} onClick={() => setForm((current) => ({ ...current, role: "user" }))}><span className="role-icon" aria-hidden="true">✳</span><span className="role-copy"><strong>Player</strong><small>Discover and track games</small></span><span className="role-check" aria-hidden="true">✓</span></button>
            <button type="button" className={`role-option ${form.role === "admin" ? "selected" : ""}`} aria-pressed={form.role === "admin"} onClick={() => setForm((current) => ({ ...current, role: "admin" }))}><span className="role-icon role-icon-admin" aria-hidden="true">⌘</span><span className="role-copy"><strong>Admin</strong><small>Manage the game catalog</small></span><span className="role-check" aria-hidden="true">✓</span></button>
          </div><span className="field-hint">Admins can manage shared catalog data and refresh everyone’s recommendations.</span></div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? <Spinner/> : registering ? "Create account" : "Sign in"}<span aria-hidden="true">↗</span></button>
        </form>
        <p className="auth-switch">{registering ? "Already have an account?" : "New to Savepoint?"} <button type="button" className="inline-button" onClick={() => { setMode(registering ? "login" : "register"); clearNotice(); }}>{registering ? "Sign in" : "Create an account"}</button></p>
        <p className="auth-legal">By continuing, you agree to keep the game night debates friendly.</p>
      </div>
    </section>
  </main>;
}

function Field({ label, hint, children }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}

function PasswordInput({ value, onChange, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  return <span className="password-control">
    <input {...inputProps} type={visible ? "text" : "password"} value={value} onChange={onChange}/>
    <button className="password-toggle" type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible((current) => !current)}>{visible ? "Hide" : "Show"}</button>
  </span>;
}

function Notice({ notice, onClose }) {
  if (!notice) return null;
  return <div className={`notice notice-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
    <span className="notice-icon">{notice.type === "error" ? "!" : "✓"}</span><span>{notice.text}</span>
    <button className="notice-close" onClick={onClose} aria-label="Dismiss message">×</button>
  </div>;
}

function Spinner() { return <span className="spinner" aria-label="Working"/>; }

function App() {
  const [user, setUser] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const [page, setPage] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [library, setLibrary] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [dismissedRecommendations, setDismissedRecommendations] = useState([]);
  const [favoriteGenre, setFavoriteGenre] = useState(null);
  const [search, setSearch] = useState("");
  const [catalog, setCatalog] = useState([]);
  const [searched, setSearched] = useState(false);
  const [gameDetails, setGameDetails] = useState({});

  const isAdmin = user?.UserRole?.toLowerCase() === "admin";
  const visibleRecommendations = recommendations.filter((item) => !dismissedRecommendations.includes(item.RecommendationID));
  const visibleNav = useMemo(() => isAdmin ? [...nav, ["admin", "Admin tools", "⌘"]] : nav, [isAdmin]);

  const loadLibrary = useCallback(async () => {
    const rows = await api("/users/me/library");
    setLibrary(rows);
    return rows;
  }, []);
  const loadRecommendations = useCallback(async () => {
    const rows = await api("/users/me/recommendations");
    setRecommendations(rows);
    return rows;
  }, []);
  const loadFavoriteGenre = useCallback(async () => {
    const row = await api("/users/me/favorite-genre");
    setFavoriteGenre(row);
    return row;
  }, []);
  const loadWorkspace = useCallback(async () => {
    const results = await Promise.allSettled([loadLibrary(), loadRecommendations(), loadFavoriteGenre()]);
    return results;
  }, [loadFavoriteGenre, loadLibrary, loadRecommendations]);

  useEffect(() => {
    if (!sessionStorage.getItem("access_token")) { setRestoring(false); return; }
    api("/users/me").then(async (currentUser) => {
      setUser(currentUser);
      await loadWorkspace();
    }).catch(() => sessionStorage.removeItem("access_token")).finally(() => setRestoring(false));
  }, [loadWorkspace]);

  async function perform(action, successText) {
    setBusy(true); setNotice(null);
    try {
      const result = await action();
      if (successText) setNotice({ type: "success", text: successText });
      return result;
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Something went wrong. Try again." });
      return undefined;
    } finally { setBusy(false); }
  }

  async function handleLogin(form, registering) {
    await perform(async () => {
      if (registering) await api("/users", { method: "POST", body: JSON.stringify({ username: form.username.trim(), email: form.email.trim(), password: form.password, role: form.role }) });
      const signedInUser = await signIn(form.email.trim(), form.password);
      setUser(signedInUser); setPage("overview"); setDismissedRecommendations([]);
      await loadWorkspace();
    }, registering ? "Your account is ready. Welcome to Savepoint." : `Welcome back, ${form.email.split("@")[0]}.`);
  }

  async function handleLogout() {
    await perform(async () => {
      try { await signOut(); }
      finally {
        sessionStorage.removeItem("access_token");
        setUser(null); setLibrary([]); setRecommendations([]); setFavoriteGenre(null); setCatalog([]); setDismissedRecommendations([]);
        setPage("overview");
      }
    });
  }

  async function searchGames(event) {
    event?.preventDefault();
    await perform(async () => {
      const rows = await api(`/games?search=${encodeURIComponent(search.trim())}&limit=60`);
      setCatalog(rows); setSearched(true);
    });
  }

  async function addGameToLibrary(gameId, gameTitle) {
    await perform(async () => {
      await api("/users/me/library", { method: "POST", body: JSON.stringify({ game_id: gameId, status: "Wishlist" }) });
      await loadLibrary();
    }, `${gameTitle} added to your wishlist.`);
  }

  async function toggleGameDetails(gameId) {
    if (gameDetails[gameId]) {
      setGameDetails((current) => ({ ...current, [gameId]: null }));
      return;
    }
    await perform(async () => {
      const [average, ratings] = await Promise.all([
        api(`/games/${gameId}/average-rating`),
        api(`/games/${gameId}/ratings`),
      ]);
      setGameDetails((current) => ({ ...current, [gameId]: { average, ratings } }));
    });
  }

  if (restoring) return <main className="restore-screen"><Brand/><div className="restore-line"><Spinner/> Restoring your session</div></main>;
  if (!user) return <AuthScreen onLogin={handleLogin} busy={busy} notice={notice} clearNotice={() => setNotice(null)}/>;

  const pageTitle = {
    overview: ["YOUR SPACE", "Good to see you", "A little more game, a little less scrolling."],
    discover: ["THE CATALOG", "Find your next game", "A few good options, picked from the full collection."],
    library: ["YOUR COLLECTION", "My library", "Keep track of what you want to play, are playing, and have finished."],
    recommendations: ["PICKED FOR YOU", "Your next favorites", "Suggestions based on the genres in your library."],
    profile: ["ACCOUNT", "Your profile", "Keep your account details up to date."],
    admin: ["BACKSTAGE", "Admin tools", "Manage catalog records and refresh community recommendations."],
  }[page] || [];

  return <div className="app-shell">
    <aside className="sidebar">
      <Brand/>
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {visibleNav.map(([id, label, glyph]) => <button key={id} className={`nav-link ${page === id ? "active" : ""}`} onClick={() => { setPage(id); setNotice(null); }}>
          <span className="nav-glyph" aria-hidden="true">{glyph}</span><span>{label}</span>{id === "recommendations" && recommendations.length > 0 && <span className="nav-count">{recommendations.length}</span>}
        </button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip"><span className="tip-spark">✳</span><p>Small steps count.<br/><strong>Add one game today.</strong></p><button onClick={() => setPage("discover")}>Explore games <span>↗</span></button></div>
        <button className="account-chip" onClick={() => setPage("profile")}>
          <span className="avatar">{initials(user)}</span><span className="account-copy"><strong>{user.Username}</strong><small>{isAdmin ? "Administrator" : "Player"}</small></span><span className="account-arrow">↗</span>
        </button>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <div className="breadcrumbs"><span>Savepoint</span><span className="crumb-slash">/</span><strong>{pageTitle[1]}</strong></div>
        <div className="topbar-actions"><span className="connection-indicator"><i/> Connected</span><button className="icon-button" title="Profile" onClick={() => setPage("profile")}>{initials(user)}</button><button className="button button-quiet signout" onClick={handleLogout}>Sign out</button></div>
      </header>
      <div className="page-content">
        <div className="page-heading"><div><p className="eyebrow">{pageTitle[0]}</p><h1>{pageTitle[1]}{page === "overview" && <span className="heading-dot">.</span>}</h1><p className="page-subtitle">{pageTitle[2]}</p></div><span className="today-pill">✳ &nbsp;YOUR GAME SPACE</span></div>
        {notice && <Notice notice={notice} onClose={() => setNotice(null)}/>}

        {page === "overview" && <Overview library={library} recommendations={visibleRecommendations} favoriteGenre={favoriteGenre} onNavigate={setPage} onRefresh={() => perform(async () => { await api("/users/me/recommendations/refresh", { method: "POST" }); setDismissedRecommendations([]); await loadRecommendations(); }, "Recommendations refreshed.")}/>}
        {page === "discover" && <Discover search={search} setSearch={setSearch} catalog={catalog} searched={searched} busy={busy} onSearch={searchGames} onAdd={addGameToLibrary} details={gameDetails} onToggleDetails={toggleGameDetails}/>}
        {page === "library" && <LibraryView rows={library} busy={busy} onReload={() => perform(loadLibrary)} onUpdateStatus={(id, value) => perform(async () => { await api(`/users/me/library/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: value }) }); await loadLibrary(); }, "Game status updated.")} onRate={(id, value) => perform(async () => { await api(`/users/me/library/${id}/rating`, { method: "PATCH", body: JSON.stringify({ rating: Number(value) }) }); await loadLibrary(); }, "Rating saved.")} onLogHours={(id, value) => perform(async () => { await api(`/users/me/library/${id}/playtime`, { method: "PATCH", body: JSON.stringify({ value: Number(value) }) }); await loadLibrary(); }, "Playtime logged.")} onRemove={(id, title) => { if (window.confirm(`Remove ${title} from your library?`)) perform(async () => { await api(`/users/me/library/${id}`, { method: "DELETE" }); await loadLibrary(); }, "Game removed from your library."); }}/>}
        {page === "recommendations" && <Recommendations rows={visibleRecommendations} busy={busy} onRefresh={() => perform(async () => { await api("/users/me/recommendations/refresh", { method: "POST" }); setDismissedRecommendations([]); await loadRecommendations(); }, "Your recommendations are up to date.")} onResponse={(id, accepted) => perform(async () => { await api(`/users/me/recommendations/${id}`, { method: "PATCH", body: JSON.stringify({ accepted }) }); if (!accepted) setDismissedRecommendations((current) => [...current, id]); await loadRecommendations(); }, accepted ? "Saved to your picks." : "Feedback saved.")}/>}
        {page === "profile" && <ProfileView user={user} busy={busy} onSave={(data) => perform(async () => { const updated = await api("/users/me", { method: "PATCH", body: JSON.stringify(data) }); setUser(updated); }, "Profile updated.")} onDelete={() => { if (window.confirm("Delete your account and your game library? This cannot be undone.")) perform(async () => { await api("/users/me", { method: "DELETE" }); sessionStorage.removeItem("access_token"); setUser(null); setLibrary([]); }, ""); }}/>} 
        {page === "admin" && isAdmin && <AdminPanel busy={busy} onRun={perform} onReload={async () => { await loadWorkspace(); }}/>} 
        <footer className="page-footer"><span>Savepoint · Make room for one more.</span><span>Built for players, by players <i>✳</i></span></footer>
      </div>
    </main>
  </div>;
}

function Overview({ library, recommendations, favoriteGenre, onNavigate, onRefresh }) {
  const recent = library.slice(0, 4);
  return <>
    <section className="welcome-banner">
      <div className="welcome-copy"><span className="welcome-kicker">YOUR COLLECTION IS WAITING</span><h2>Every great session<br/>starts somewhere.</h2><p>Track what you play and let your taste lead the way.</p><button className="button button-light" onClick={() => onNavigate("discover")}>Explore the catalog <span>↗</span></button></div>
      <div className="welcome-orb"><div className="orb-inner">SP<span>✳</span></div><i className="orb-ring ring-a"/><i className="orb-ring ring-b"/><i className="orb-dot dot-a"/><i className="orb-dot dot-b"/></div>
      <div className="banner-index">01 <span>/ 04</span></div>
    </section>
    <section className="stat-grid">
      <StatCard label="IN YOUR LIBRARY" value={library.length} detail="games saved" icon="▤" tone="mint"/>
      <StatCard label="READY WHEN YOU ARE" value={recommendations.length} detail="recommendations" icon="✦" tone="lilac"/>
      <StatCard label="YOUR TOP GENRE" value={favoriteGenre?.GenreName || "—"} detail={favoriteGenre ? `${favoriteGenre.GamesInGenre} games in your library` : "Add games to find your style"} icon="◈" tone="peach" compact/>
    </section>
    <div className="section-row"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>In your library</h2></div><button className="text-link" onClick={() => onNavigate("library")}>View library <span>↗</span></button></div>
    {recent.length ? <div className="mini-game-grid">{recent.map((game, index) => <MiniGame key={game.GameID} game={game} index={index}/>)}</div> : <EmptyState icon="▤" title="Your library starts here" text="Search the catalog and save a game you want to play." action="Find a game" onClick={() => onNavigate("discover")}/>}
    <div className="section-row rec-section"><div><p className="eyebrow">A LITTLE NUDGE</p><h2>Made for your taste</h2></div><button className="text-link" onClick={onRefresh}>Refresh picks <span>↻</span></button></div>
    {recommendations.length ? <div className="recommendation-strip">{recommendations.slice(0, 3).map((game) => <div className="recommendation-mini" key={game.RecommendationID}><span className="mini-spark">✳</span><div><strong>{game.Title}</strong><small>{game.Reason || "A pick for your library"}</small></div><span className="mini-score">{game.Score} match</span></div>)}</div> : <div className="soft-empty"><span>✳</span><p>Add a few games to your library, then refresh your picks.</p><button className="text-link" onClick={() => onNavigate("discover")}>Browse games ↗</button></div>}
  </>;
}

function StatCard({ label, value, detail, icon, tone, compact }) {
  return <article className={`stat-card stat-${tone}`}><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><div className={`stat-value ${compact ? "stat-value-compact" : ""}`}>{value}</div><div className="stat-detail">{detail}</div></article>;
}

function MiniGame({ game, index }) {
  const colors = ["cover-sage", "cover-lilac", "cover-sun", "cover-blue"];
  return <article className="mini-game"><div className={`mini-cover ${colors[index % colors.length]}`}><span className="cover-initial">{(game.Title || "G").slice(0, 1)}</span><span className="cover-platform">SP · {String(game.ReleaseYr || "GAME").slice(0, 4)}</span></div><div className="mini-game-info"><strong>{game.Title}</strong><span>{game.Status} <i>·</i> {game.HoursPlayed || 0}h played</span></div><span className="mini-game-arrow">↗</span></article>;
}

function Discover({ search, setSearch, catalog, searched, busy, onSearch, onAdd, details, onToggleDetails }) {
  return <section className="panel">
    <div className="discover-toolbar"><form className="catalog-search" onSubmit={onSearch}><span className="search-icon">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by game title..." aria-label="Search by game title"/><button className="button button-primary" disabled={busy}>{busy ? <Spinner/> : "Search"}</button></form><span className="catalog-count">{searched ? `${catalog.length} games found` : "5,000+ games to explore"}</span></div>
    {!searched ? <div className="catalog-placeholder"><div className="placeholder-sigil">⌕</div><h2>What are you in the mood for?</h2><p>Search the catalog to find your next adventure.</p></div> : catalog.length ? <div className="catalog-grid">{catalog.map((game, index) => <CatalogCard key={game.GameID} game={game} index={index} busy={busy} detail={details[game.GameID]} onAdd={onAdd} onToggleDetails={onToggleDetails}/>)}</div> : <EmptyState icon="⌕" title="No games found" text="Try another title or a shorter search."/>}
  </section>;
}

function CatalogCard({ game, index, busy, detail, onAdd, onToggleDetails }) {
  const covers = ["cover-sage", "cover-lilac", "cover-sun", "cover-blue", "cover-rose"];
  return <article className="catalog-card"><div className={`catalog-cover ${covers[index % covers.length]}`}><span>{(game.Title || "G").slice(0, 1)}</span><small>{game.ReleaseYr || "YEAR UNKNOWN"}</small><i>✳</i></div><div className="catalog-card-body"><div className="catalog-title-row"><h3>{game.Title}</h3><span className="catalog-id">#{game.GameID}</span></div><p className="catalog-meta">{game.Publisher || "Publisher unavailable"}</p><div className="catalog-rating"><span>★ {game.AverageRating ? Number(game.AverageRating).toFixed(1) : "New"}</span><span>{game.RatingCount || 0} ratings</span></div>
      {detail && <div className="rating-details"><strong>Community ratings</strong><span>Average: {detail.average?.AverageRating == null ? "No ratings yet" : Number(detail.average.AverageRating).toFixed(1)}/10</span><span>{detail.ratings?.length || 0} individual ratings</span></div>}
      <div className="catalog-card-actions"><button className="button button-small button-primary" disabled={busy} onClick={() => onAdd(game.GameID, game.Title)}>＋ Add to wishlist</button><button className="button button-small button-quiet" disabled={busy} onClick={() => onToggleDetails(game.GameID)}>{detail ? "Hide ratings" : "Ratings"}</button></div>
    </div></article>;
}

function LibraryView({ rows, busy, onReload, onUpdateStatus, onRate, onLogHours, onRemove }) {
  const [hours, setHours] = useState({});
  const [ratings, setRatings] = useState({});
  const [filter, setFilter] = useState("All games");
  const filtered = filter === "All games" ? rows : rows.filter((row) => row.Status === filter);
  return <section className="panel">
    <div className="library-toolbar"><div className="filter-tabs">{["All games", ...statuses].map((status) => <button key={status} className={filter === status ? "filter-active" : ""} onClick={() => setFilter(status)}>{status}{status === "All games" && <span>{rows.length}</span>}</button>)}</div><button className="button button-quiet" disabled={busy} onClick={onReload}>↻ Refresh</button></div>
    {filtered.length ? <div className="library-list">{filtered.map((game, index) => <article className="library-row" key={game.GameID}><div className={`library-cover cover-${["sage", "lilac", "sun", "blue", "rose"][index % 5]}`}><span>{(game.Title || "G").slice(0, 1)}</span></div><div className="library-main"><div className="library-title-line"><div><h3>{game.Title}</h3><p>{game.Publisher || "Publisher unavailable"} <i>·</i> {game.ReleaseYr || "Release year unknown"}</p></div><span className="hours-pill">◷ {game.HoursPlayed || 0}h</span></div><div className="library-controls"><label className="inline-control"><span>Status</span><select value={game.Status} disabled={busy} onChange={(event) => onUpdateStatus(game.GameID, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><form className="inline-control rating-control" onSubmit={(event) => { event.preventDefault(); onRate(game.GameID, ratings[game.GameID] ?? game.Rating); }}><span>Your rating</span><div className="inline-input-group"><input aria-label={`Rating for ${game.Title}`} type="number" min="1" max="10" placeholder="—" value={ratings[game.GameID] ?? game.Rating ?? ""} onChange={(event) => setRatings((state) => ({ ...state, [game.GameID]: event.target.value }))}/><button className="mini-submit" disabled={busy || !(ratings[game.GameID] ?? game.Rating)}>Save</button></div></form><form className="inline-control hours-control" onSubmit={(event) => { event.preventDefault(); onLogHours(game.GameID, hours[game.GameID]); setHours((state) => ({ ...state, [game.GameID]: "" })); }}><span>Log hours</span><div className="inline-input-group"><input aria-label={`Hours to log for ${game.Title}`} type="number" min="1" placeholder="0" value={hours[game.GameID] || ""} onChange={(event) => setHours((state) => ({ ...state, [game.GameID]: event.target.value }))}/><button className="mini-submit" disabled={busy || !hours[game.GameID]}>＋</button></div></form><button className="remove-link" disabled={busy} onClick={() => onRemove(game.GameID, game.Title)}>Remove</button></div></div></article>)}</div> : <EmptyState icon="▤" title={rows.length ? "Nothing in this shelf yet" : "Your library is waiting"} text={rows.length ? "Choose another status filter." : "Search the catalog and add a game to your wishlist."}/>}
  </section>;
}

function Recommendations({ rows, busy, onRefresh, onResponse }) {
  return <section className="panel">
    <div className="recommendation-header"><div><span className="recommendation-banner-spark">✳</span><div><strong>A little discovery goes a long way.</strong><p>These picks share genres with games you already enjoy.</p></div></div><button className="button button-light" disabled={busy} onClick={onRefresh}>{busy ? <Spinner/> : "↻ Refresh my picks"}</button></div>
    {rows.length ? <div className="recommendation-grid">{rows.map((game, index) => <article className="recommendation-card" key={game.RecommendationID}><div className={`recommendation-cover cover-${["lilac", "sun", "sage", "blue"][index % 4]}`}><span>{(game.Title || "G").slice(0, 1)}</span><small>YOUR NEXT PICK</small></div><div className="recommendation-card-body"><div className="match-label"><span>✦</span> {game.Score || 0} genre matches</div><h3>{game.Title}</h3><p>{game.ReleaseYr || "Release year unknown"} <i>·</i> {game.Publisher || "Publisher unavailable"}</p><div className="recommendation-reason">{game.Reason || "Picked for your taste"}</div><div className="community-rating"><span>Community score</span><strong>{game.CommunityScore == null ? "New" : Number(game.CommunityScore).toFixed(1)}<small>/10</small></strong></div><div className="recommendation-actions"><button className={`button ${game.AcceptRecommendation ? "button-saved" : "button-primary"}`} disabled={busy || game.AcceptRecommendation} onClick={() => onResponse(game.RecommendationID, true)}>{game.AcceptRecommendation ? "✓ In your picks" : "Add to picks"}</button><button className="dismiss-button" disabled={busy} onClick={() => onResponse(game.RecommendationID, false)}>Not for me</button></div></div></article>)}</div> : <EmptyState icon="✦" title="Your picks are taking shape" text="Add a few games to your library, then refresh recommendations to see what fits."/>}
  </section>;
}

function ProfileView({ user, busy, onSave, onDelete }) {
  const [username, setUsername] = useState(user.Username || "");
  const [email, setEmail] = useState(user.Email || "");
  const [password, setPassword] = useState("");
  return <div className="profile-layout"><section className="panel profile-panel"><div className="profile-identity"><span className="profile-avatar">{initials(user)}</span><div><h2>{user.Username}</h2><p>{user.UserRole?.toLowerCase() === "admin" ? "Administrator account" : "Player account"}</p></div><span className="member-since">MEMBER SINCE<br/><strong>{user.DateJoined ? new Date(user.DateJoined).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "SAVEPOINT"}</strong></span></div><div className="form-divider"/><form className="profile-form" onSubmit={(event) => { event.preventDefault(); onSave({ username: username.trim(), email: email.trim(), password: password || null }); setPassword(""); }}><div className="form-heading"><div><p className="eyebrow">ACCOUNT DETAILS</p><h3>Make it yours</h3></div></div><div className="form-grid"><Field label="Username"><input required maxLength="50" value={username} onChange={(event) => setUsername(event.target.value)}/></Field><Field label="Email"><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)}/></Field><Field label="New password" hint="Leave blank to keep your current password."><PasswordInput minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Optional"/></Field></div><button className="button button-primary" disabled={busy}>Save changes <span>↗</span></button></form><div className="form-divider"/><div className="danger-zone"><div><strong>Delete your account</strong><p>Your account and saved library will be permanently removed.</p></div><button className="button button-danger-quiet" disabled={busy} onClick={onDelete}>Delete account</button></div></section><aside className="profile-note"><span className="note-spark">✳</span><p className="eyebrow">A QUICK NOTE</p><h3>Your app account is separate from your Microsoft Entra database sign-in.</h3><p>Use your Savepoint email and password here. Entra is only used behind the scenes to connect the app to its database.</p></aside></div>;
}

function AdminPanel({ busy, onRun, onReload }) {
  const [tab, setTab] = useState("catalog");
  const [result, setResult] = useState(null);
  const [platformForm, setPlatformForm] = useState({ name: "", manufacturer: "" });
  const [developerName, setDeveloperName] = useState("");
  const [genreName, setGenreName] = useState("");
  const [gameForm, setGameForm] = useState({ title: "", release_year: "", publisher: "", developer_id: "", platform_id: "", genre_id: "" });
  const [platformCount, setPlatformCount] = useState("");
  const [lookup, setLookup] = useState({ type: "developer", id: "" });
  const [linkForm, setLinkForm] = useState({ game_id: "", id: "", type: "platform" });

  async function submit(event, action, success) {
    event.preventDefault();
    await onRun(async () => {
      const data = await action();
      if (data !== undefined) setResult(data);
      await onReload();
    }, success);
  }

  return <div className="admin-layout"><div className="admin-main"><div className="admin-tabs">{[["catalog", "Add to catalog"], ["lookups", "Look up games"], ["tools", "Database tools"]].map(([id, label]) => <button key={id} className={tab === id ? "admin-tab active" : "admin-tab"} onClick={() => { setTab(id); setResult(null); }}>{label}</button>)}</div>
    {tab === "catalog" && <div className="admin-section-grid"><AdminForm title="Add a platform" subtitle="A new console or storefront." onSubmit={(event) => submit(event, () => api("/admin/platforms", { method: "POST", body: JSON.stringify({ name: platformForm.name, manufacturer: platformForm.manufacturer || null }) }), "Platform added.")}><Field label="Platform name"><input required maxLength="50" value={platformForm.name} onChange={(e) => setPlatformForm({ ...platformForm, name: e.target.value })} placeholder="e.g. Nintendo Switch 2"/></Field><Field label="Manufacturer"><input maxLength="100" value={platformForm.manufacturer} onChange={(e) => setPlatformForm({ ...platformForm, manufacturer: e.target.value })} placeholder="Optional"/></Field><button className="button button-primary" disabled={busy}>Add platform</button></AdminForm>
      <AdminForm title="Add a developer" subtitle="Give the studio a place in the catalog." onSubmit={(event) => submit(event, () => api("/admin/developers", { method: "POST", body: JSON.stringify({ name: developerName }) }), "Developer added.")}><Field label="Developer name"><input required maxLength="100" value={developerName} onChange={(e) => setDeveloperName(e.target.value)} placeholder="Studio name"/></Field><button className="button button-primary" disabled={busy}>Add developer</button></AdminForm>
      <AdminForm title="Add a genre" subtitle="Make room for another kind of play." onSubmit={(event) => submit(event, () => api("/admin/genres", { method: "POST", body: JSON.stringify({ name: genreName }) }), "Genre added.")}><Field label="Genre name"><input required maxLength="50" value={genreName} onChange={(e) => setGenreName(e.target.value)} placeholder="e.g. Cozy"/></Field><button className="button button-primary" disabled={busy}>Add genre</button></AdminForm>
      <AdminForm title="Add a game" subtitle="Requires existing developer, platform, and genre IDs." onSubmit={(event) => submit(event, () => api("/admin/games", { method: "POST", body: JSON.stringify({ title: gameForm.title, release_year: gameForm.release_year ? Number(gameForm.release_year) : null, publisher: gameForm.publisher || null, developer_id: Number(gameForm.developer_id), platform_id: Number(gameForm.platform_id), genre_id: Number(gameForm.genre_id) }) }), "Game added.")}><Field label="Game title"><input required maxLength="150" value={gameForm.title} onChange={(e) => setGameForm({ ...gameForm, title: e.target.value })}/></Field><div className="form-grid admin-game-fields"><Field label="Release year"><input type="number" min="1950" max="2100" value={gameForm.release_year} onChange={(e) => setGameForm({ ...gameForm, release_year: e.target.value })}/></Field><Field label="Publisher"><input maxLength="100" value={gameForm.publisher} onChange={(e) => setGameForm({ ...gameForm, publisher: e.target.value })}/></Field><Field label="Developer ID"><input required type="number" min="1" value={gameForm.developer_id} onChange={(e) => setGameForm({ ...gameForm, developer_id: e.target.value })}/></Field><Field label="Platform ID"><input required type="number" min="1" value={gameForm.platform_id} onChange={(e) => setGameForm({ ...gameForm, platform_id: e.target.value })}/></Field><Field label="Genre ID"><input required type="number" min="1" value={gameForm.genre_id} onChange={(e) => setGameForm({ ...gameForm, genre_id: e.target.value })}/></Field></div><button className="button button-primary" disabled={busy}>Add game</button></AdminForm>
      <AdminForm title="Link another platform or genre" subtitle="Add a catalog relationship to an existing game." onSubmit={(event) => submit(event, () => api(`/admin/games/${Number(linkForm.game_id)}/${linkForm.type === "platform" ? "platforms" : "genres"}`, { method: "POST", body: JSON.stringify({ id: Number(linkForm.id) }) }), "Game relationship added.")}><div className="form-grid"><Field label="Game ID"><input type="number" min="1" required value={linkForm.game_id} onChange={(e) => setLinkForm({ ...linkForm, game_id: e.target.value })}/></Field><Field label="Relationship"><select value={linkForm.type} onChange={(e) => setLinkForm({ ...linkForm, type: e.target.value })}><option value="platform">Platform</option><option value="genre">Genre</option></select></Field><Field label={linkForm.type === "platform" ? "Platform ID" : "Genre ID"}><input type="number" min="1" required value={linkForm.id} onChange={(e) => setLinkForm({ ...linkForm, id: e.target.value })}/></Field></div><button className="button button-primary" disabled={busy}>Link to game</button></AdminForm></div>}
    {tab === "lookups" && <div className="admin-section-grid"><AdminForm title="Games by developer or genre" subtitle="Open a list using its database ID." onSubmit={(event) => submit(event, () => api(`/${lookup.type === "developer" ? "developers" : "genres"}/${Number(lookup.id)}/games`), "Catalog results loaded.")}><div className="form-grid"><Field label="Look up by"><select value={lookup.type} onChange={(e) => setLookup({ ...lookup, type: e.target.value })}><option value="developer">Developer</option><option value="genre">Genre</option></select></Field><Field label={`${lookup.type === "developer" ? "Developer" : "Genre"} ID`}><input type="number" min="1" required value={lookup.id} onChange={(e) => setLookup({ ...lookup, id: e.target.value })}/></Field></div><button className="button button-primary" disabled={busy}>List games</button></AdminForm><AdminForm title="Platform game count" subtitle="See how many catalog games are available on a platform." onSubmit={(event) => submit(event, async () => { const data = await api(`/platforms/${Number(platformCount)}/games/count`); return data; }, "Platform count loaded.")}><Field label="Platform ID"><input type="number" min="1" required value={platformCount} onChange={(e) => setPlatformCount(e.target.value)}/></Field><button className="button button-primary" disabled={busy}>Count games</button></AdminForm></div>}
    {tab === "tools" && <div className="admin-tool-card"><span className="tool-icon">✦</span><div><p className="eyebrow">RECOMMENDATION ENGINE</p><h3>Refresh everyone’s picks</h3><p>Rebuild recommendations for all registered players from their library genres and community ratings.</p><button className="button button-primary" disabled={busy} onClick={() => onRun(async () => { await api("/admin/recommendations/refresh-all", { method: "POST" }); await onReload(); }, "All recommendations refreshed.")}>{busy ? <Spinner/> : "Refresh all recommendations"} <span>↗</span></button></div></div>}
    {result !== null && <div className="admin-result"><div className="result-heading"><span>RESULT</span><button className="dismiss-button" onClick={() => setResult(null)}>Dismiss</button></div>{Array.isArray(result) ? result.length ? <div className="admin-result-list">{result.map((row, index) => <div key={row.GameID || index}><strong>{row.Title}</strong><span>{row.ReleaseYr || "Year unknown"} · {row.Publisher || "Publisher unknown"}</span></div>)}</div> : <p>No matching games found.</p> : <pre>{JSON.stringify(result, null, 2)}</pre>}</div>}
    </div><aside className="admin-aside"><div className="admin-aside-mark">⌘</div><p className="eyebrow">ADMIN ACCESS</p><h3>Keep the catalog fresh.</h3><p>New IDs are returned after you add platforms, developers, and genres. Use those IDs when adding games or relationships.</p><div className="admin-aside-note"><strong>Heads up</strong><span>The shared catalog is already loaded. Add records only when you need them; never rerun the populate script against the shared database.</span></div></aside></div>;
}

function AdminForm({ title, subtitle, onSubmit, children }) {
  return <form className="admin-form" onSubmit={onSubmit}><div className="admin-form-heading"><span className="admin-form-icon">✳</span><div><h3>{title}</h3><p>{subtitle}</p></div></div>{children}</form>;
}

function EmptyState({ icon, title, text, action, onClick }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{text}</p>{action && <button className="button button-primary" onClick={onClick}>{action} ↗</button>}</div>;
}

export default App;
