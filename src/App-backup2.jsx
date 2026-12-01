
import React, { useEffect, useState } from "react";
import "./App.css";
import Auth from "./Auth";
import { supabase } from "./supabase";

const starterStories = [
  {
    id: 1,
    title: "The Moon Between Us",
    author: "Ananya Writes",
    genre: "Romance",
    description: "Two strangers keep meeting in their dreams. But what happens when one of them begins remembering?",
    cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900",
    link: "https://pratilipi.com/",
    chapters: 24,
    reads: "12.4K"
  },
  {
    id: 2,
    title: "The Last Train",
    author: "Arjun K.",
    genre: "Mystery",
    description: "A train that arrives at midnight. A passenger who shouldn't exist. One journey that changes everything.",
    cover: "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=900",
    link: "https://pratilipi.com/",
    chapters: 18,
    reads: "8.1K"
  },
  {
    id: 3,
    title: "A Thousand Paper Cranes",
    author: "Mira",
    genre: "Drama",
    description: "She leaves a crane every day at his doorstep, until one day he finally opens the door.",
    cover: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900",
    link: "https://pratilipi.com/",
    chapters: 31,
    reads: "21K"
  },
  {
    id: 4,
    title: "The Witch's Library",
    author: "Ink & Ember",
    genre: "Fantasy",
    description: "A library where books remember their readers. One apprentice discovers a book that remembers her future.",
    cover: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=900",
    link: "https://pratilipi.com/",
    chapters: 15,
    reads: "6.7K"
  },
  {
    id: 5,
    title: "Coffee After Rain",
    author: "Sana Stories",
    genre: "Slice of Life",
    description: "A tiny café, rainy afternoons, and an unexpected friendship between two people who stopped believing in love.",
    cover: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=900",
    link: "https://pratilipi.com/",
    chapters: 20,
    reads: "9.2K"
  }
];

const readStorage = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const [stories, setStories] = useState(() =>
    readStorage("ss_stories", starterStories)
  );

  const [liked, setLiked] = useState(() =>
    readStorage("ss_liked", [])
  );

  const [viewed, setViewed] = useState(() =>
    readStorage("ss_viewed", [])
  );

  const [activeTab, setActiveTab] = useState("discover");
  const [genre, setGenre] = useState("All");
  const [notice, setNotice] = useState("");
  const [dragStart, setDragStart] = useState(null);

  const [form, setForm] = useState({
    title: "",
    author: "",
    genre: "Romance",
    description: "",
    link: "",
    cover: ""
  });

  useEffect(() => {
    localStorage.setItem("ss_stories", JSON.stringify(stories));
  }, [stories]);

  useEffect(() => {
    localStorage.setItem("ss_liked", JSON.stringify(liked));
  }, [liked]);

  useEffect(() => {
    localStorage.setItem("ss_viewed", JSON.stringify(viewed));
  }, [viewed]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  if (authLoading) {
    return (
      <div className="app-shell" style={{ display: "grid", placeItems: "center", minHeight: "100vh" }}>
        <p>Loading StorySwipe...</p>
      </div>
    );
  }

  if (!user) {
    return <Auth onAuthenticated={setUser} />;
  }

  const genres = [
    "All",
    "Romance",
    "Fantasy",
    "Mystery",
    "Thriller",
    "Drama",
    "Horror",
    "Slice of Life",
    "Poetry"
  ];

  const availableStories = stories.filter(
    story =>
      !liked.includes(story.id) &&
      !viewed.includes(story.id) &&
      (genre === "All" || story.genre === genre)
  );

  const currentStory = availableStories[0];

  const savedStories = stories.filter(story =>
    liked.includes(story.id)
  );

  const viewedStories = stories.filter(story =>
    viewed.includes(story.id)
  );

  function skipStory(story) {
    if (!story) return;
    setViewed(prev => [...new Set([...prev, story.id])]);
    setNotice("Story added to your viewed list");
  }

  function likeStory(story) {
    if (!story) return;
    setLiked(prev => [...new Set([...prev, story.id])]);
    setNotice("Added to your Wishlist ♥");
  }

  function handlePointerDown(e) {
    setDragStart(e.clientX);
  }

  function handlePointerUp(e) {
    if (dragStart === null || !currentStory) return;

    const distance = e.clientX - dragStart;

    if (distance > 75) {
      likeStory(currentStory);
    } else if (distance < -75) {
      skipStory(currentStory);
    }

    setDragStart(null);
  }

  function updateForm(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function publishStory(e) {
    e.preventDefault();

    if (!form.title.trim() || !form.author.trim() || !form.link.trim()) {
      setNotice("Please fill in the required fields");
      return;
    }

    const newStory = {
      ...form,
      id: Date.now(),
      cover: form.cover.trim() || "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900",
      chapters: 1,
      reads: "New"
    };

    setStories(prev => [newStory, ...prev]);
    setForm({
      title: "",
      author: "",
      genre: "Romance",
      description: "",
      link: "",
      cover: ""
    });

    setGenre("All");
    setActiveTab("discover");
    setNotice("Your story is now in Discover! ✨");
  }

  function removeSaved(id) {
    setLiked(prev => prev.filter(item => item !== id));
    setNotice("Removed from Wishlist");
  }

  function clearViewed() {
    setViewed([]);
    setNotice("Viewed history cleared");
  }

  function resetDemo() {
    if (!window.confirm("Reset all your demo stories and saved data?")) return;

    setStories(starterStories);
    setLiked([]);
    setViewed([]);
    setGenre("All");
    setActiveTab("discover");
    setNotice("Demo data reset");
  }

  function StoryItem({ story, showRemove = false }) {
    return (
      <div className="story-list-item">
        <img
          className="list-cover"
          src={story.cover}
          alt={story.title}
        />

        <div className="list-info">
          <span className="genre-label">{story.genre}</span>
          <h3>{story.title}</h3>
          <p className="list-author">by {story.author}</p>
          <p className="list-description">{story.description}</p>

          <div className="list-actions">
            <a
              className="small-primary"
              href={story.link}
              target="_blank"
              rel="noreferrer"
            >
              Read story ↗
            </a>

            {showRemove && (
              <button
                className="small-secondary"
                onClick={() => removeSaved(story.id)}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  function Navigation() {
    const items = [
      { id: "discover", icon: "◈", label: "Discover" },
      { id: "wishlist", icon: "♡", label: "Wishlist", count: liked.length },
      { id: "mailbox", icon: "✉", label: "Mailbox", count: liked.length },
      { id: "viewed", icon: "◷", label: "Viewed" },
      { id: "profile", icon: "◎", label: "My Studio" }
    ];

    return (
      <nav className="sidebar-nav">
        {items.map(item => (
          <button
            key={item.id}
            className={`nav-item ${activeTab === item.id ? "active" : ""}`}
            onClick={() => setActiveTab(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.count > 0 && (
              <span className="nav-count">{item.count}</span>
            )}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <div className="app-shell">

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-symbol">S</div>
          <div>
            <h1>story<span>swipe</span></h1>
            <p>Stories find their readers.</p>
          </div>
        </div>

        <div className="sidebar-label">YOUR SPACE</div>
        <Navigation />

        <div className="sidebar-bottom">
          <div className="author-card">
            <div className="avatar">✍</div>
            <div>
              <strong>{user.user_metadata?.display_name || user.user_metadata?.username || user.email}</strong>
              <span>Signed in</span>
            </div>
          </div>
          <button className="reset-button" onClick={resetDemo}>
            ↻ Reset demo data
          </button>
          <button
            className="reset-button"
            onClick={() => supabase.auth.signOut()}
            style={{ marginTop: "8px" }}
          >
            ↪ Log out
          </button>
        </div>
      </aside>

      <main className="main-area">

        <header className="topbar">
          <div className="mobile-brand">
            <div className="brand-symbol">S</div>
            <strong>story<span>swipe</span></strong>
          </div>

          <div className="topbar-heading">
            {activeTab === "discover" ? "Discover stories" :
             activeTab === "wishlist" ? "Your wishlist" :
             activeTab === "mailbox" ? "Your mailbox" :
             activeTab === "viewed" ? "Recently viewed" :
             "Author studio"}
          </div>

          <button
            className="publish-top-button"
            onClick={() => setActiveTab("profile")}
          >
            + Publish a story
          </button>
        </header>

        {activeTab === "discover" && (
          <section className="discover-section">

            <div className="welcome-block">
              <div>
                <div className="eyebrow">THE STORY DISCOVERY CLUB</div>
                <h2>Find your next <span>obsession.</span></h2>
                <p>Discover stories from writers like you.</p>
              </div>
              <div className="welcome-decoration">✳</div>
            </div>

            <div className="genre-scroll">
              {genres.map(g => (
                <button
                  key={g}
                  className={`genre-chip ${genre === g ? "selected" : ""}`}
                  onClick={() => setGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>

            {currentStory ? (
              <div className="discovery-content">

                <div className="card-counter">
                  <span>CURATED FOR YOU</span>
                  <span>{availableStories.length} STORIES LEFT</span>
                </div>

                <div
                  className="discovery-card"
                  onPointerDown={handlePointerDown}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={() => setDragStart(null)}
                >
                  <div className="card-image-wrap">
                    <img
                      src={currentStory.cover}
                      alt={currentStory.title}
                      className="card-cover"
                      draggable="false"
                    />
                    <div className="cover-overlay"></div>

                    <span className="cover-category">
                      {currentStory.genre}
                    </span>

                    <div className="cover-content">
                      <div className="cover-kicker">A STORY TO DISCOVER</div>
                      <h2>{currentStory.title}</h2>
                      <p>by {currentStory.author}</p>
                    </div>
                  </div>

                  <div className="card-details">
                    <p>{currentStory.description}</p>

                    <div className="story-stats">
                      <span>◷ {currentStory.chapters} chapters</span>
                      <span>♡ {currentStory.reads} reads</span>
                    </div>
                  </div>
                </div>

                <div className="swipe-instructions">
                  <span>← PASS</span>
                  <span>SWIPE TO DISCOVER</span>
                  <span>SAVE →</span>
                </div>

                <div className="swipe-buttons">
                  <button
                    className="swipe-button pass-button"
                    onClick={() => skipStory(currentStory)}
                    aria-label="Skip story"
                  >
                    ×
                  </button>

                  <button
                    className="swipe-button info-button"
                    onClick={() => window.open(currentStory.link, "_blank")}
                    aria-label="Read story"
                  >
                    ↗
                  </button>

                  <button
                    className="swipe-button like-button"
                    onClick={() => likeStory(currentStory)}
                    aria-label="Save story"
                  >
                    ♥
                  </button>
                </div>

                <p className="swipe-footnote">
                  Swipe right to save · Swipe left to pass
                </p>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">✧</div>
                <h2>You've explored everything!</h2>
                <p>You've seen all available stories in this category.</p>
                <button
                  className="primary-button"
                  onClick={() => setGenre("All")}
                >
                  Explore all genres
                </button>
              </div>
            )}

          </section>
        )}

        {activeTab === "wishlist" && (
          <section className="page-section">
            <div className="page-heading">
              <div className="eyebrow">YOUR PERSONAL LIBRARY</div>
              <h2>Stories you <span>love.</span></h2>
              <p>Your collection of stories worth coming back to.</p>
            </div>

            <div className="section-count">{savedStories.length} SAVED STORIES</div>

            {savedStories.length ? (
              <div className="story-list">
                {savedStories.map(story => (
                  <StoryItem key={story.id} story={story} showRemove />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">♡</div>
                <h2>Your wishlist is waiting.</h2>
                <p>Swipe right on stories that catch your eye.</p>
                <button
                  className="primary-button"
                  onClick={() => setActiveTab("discover")}
                >
                  Discover stories
                </button>
              </div>
            )}
          </section>
        )}

        {activeTab === "mailbox" && (
          <section className="page-section">
            <div className="page-heading">
              <div className="eyebrow">YOUR READING INBOX</div>
              <h2>A little note <span>to read.</span></h2>
              <p>All your saved Pratilipi links, collected in one place.</p>
            </div>

            <div className="mailbox-banner">
              <div className="mail-icon">✉</div>
              <div>
                <strong>Your stories are waiting for you.</strong>
                <p>Every story you like is automatically added here.</p>
              </div>
            </div>

            {savedStories.length ? (
              <div className="story-list">
                {savedStories.map(story => (
                  <StoryItem key={story.id} story={story} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">✉</div>
                <h2>Nothing in your mailbox.</h2>
                <p>Like a story to collect its reading link here.</p>
              </div>
            )}
          </section>
        )}

        {activeTab === "viewed" && (
          <section className="page-section">
            <div className="page-heading">
              <div className="eyebrow">YOUR DISCOVERY HISTORY</div>
              <h2>Where you've <span>been.</span></h2>
              <p>Stories you've already passed on.</p>
            </div>

            <div className="viewed-header">
              <span>{viewedStories.length} VIEWED STORIES</span>
              {viewedStories.length > 0 && (
                <button className="text-button" onClick={clearViewed}>
                  Clear history
                </button>
              )}
            </div>

            {viewedStories.length ? (
              <div className="story-list">
                {viewedStories.map(story => (
                  <StoryItem key={story.id} story={story} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">◷</div>
                <h2>No history yet.</h2>
                <p>Stories you skip will appear here.</p>
              </div>
            )}
          </section>
        )}

        {activeTab === "profile" && (
          <section className="page-section studio-section">
            <div className="page-heading">
              <div className="eyebrow">THE CREATOR'S CORNER</div>
              <h2>Your stories deserve <span>readers.</span></h2>
              <p>Introduce your work to the StorySwipe community.</p>
            </div>

            <div className="studio-stats">
              <div><strong>{stories.length - starterStories.length}</strong><span>Published here</span></div>
              <div><strong>{liked.length}</strong><span>Saved stories</span></div>
              <div><strong>{viewed.length}</strong><span>Viewed stories</span></div>
            </div>

            <form className="publish-form" onSubmit={publishStory}>
              <div className="form-title">
                <div className="form-icon">✦</div>
                <div>
                  <h3>Publish a story</h3>
                  <p>Fill in the details and let readers discover your work.</p>
                </div>
              </div>

              <div className="form-grid">
                <label>
                  Story title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateForm}
                    placeholder="e.g. The Forgotten Promise"
                    required
                  />
                </label>

                <label>
                  Author / Pen name *
                  <input
                    name="author"
                    value={form.author}
                    onChange={updateForm}
                    placeholder="Your author name"
                    required
                  />
                </label>
              </div>

              <label>
                Genre
                <select name="genre" value={form.genre} onChange={updateForm}>
                  {genres.filter(g => g !== "All").map(g => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>

              <label>
                Short description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateForm}
                  placeholder="Give readers a little taste of your story..."
                  rows="4"
                />
              </label>

              <label>
                Pratilipi story URL *
                <input
                  name="link"
                  type="url"
                  value={form.link}
                  onChange={updateForm}
                  placeholder="https://pratilipi.com/..."
                  required
                />
              </label>

              <label>
                Cover image URL
                <input
                  name="cover"
                  type="url"
                  value={form.cover}
                  onChange={updateForm}
                  placeholder="Paste an image URL (optional)"
                />
              </label>

              {form.cover && (
                <div className="cover-preview">
                  <img src={form.cover} alt="Cover preview" />
                  <span>Cover preview</span>
                </div>
              )}

              <button type="submit" className="primary-button publish-submit">
                Publish to Discover ✦
              </button>

              <p className="form-note">
                This prototype saves your story in this browser only.
              </p>
            </form>
          </section>
        )}

        <footer className="footer">
          STORYSWIPE © 2026 <span>·</span> STORIES FIND THEIR READERS.
        </footer>
      </main>

      <nav className="mobile-nav">
        {[
          { id: "discover", icon: "◈", label: "Discover" },
          { id: "wishlist", icon: "♡", label: "Saved" },
          { id: "mailbox", icon: "✉", label: "Mail" },
          { id: "viewed", icon: "◷", label: "Viewed" },
          { id: "profile", icon: "◎", label: "Studio" }
        ].map(item => (
          <button
            key={item.id}
            className={activeTab === item.id ? "mobile-active" : ""}
            onClick={() => setActiveTab(item.id)}
          >
            <span>{item.icon}</span>
            <small>{item.label}</small>
          </button>
        ))}
      </nav>

      {notice && <div className="toast">{notice}</div>}

    </div>
  );
}

export default App;
