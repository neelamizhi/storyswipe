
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

  useEffect(() => {
  if (!user) return;

  async function loadCloudStories() {
    const { data, error } = await supabase
      .from("stories")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading cloud stories:", error);
      return;
    }

    const cloudStories = data.map(story => ({
      id: story.id,
      author_id: story.author_id,
      title: story.title,
      author: story.author_name,
      genre: story.genre,
      description: story.description || "",
      cover: story.cover_url || "",
      link: story.pratilipi_url || "",
      chapters: 1,
      reads: "New"
    }));

    setStories(prev => [
      ...cloudStories,
      ...prev.filter(
        story => !cloudStories.some(cloud => cloud.id === story.id)
      )
    ]);
  }

  loadCloudStories();
}, [user]);

  const [activeTab, setActiveTab] = useState("discover");
  const [genre, setGenre] = useState("For You");
  const [notice, setNotice] = useState("");
  const [dragStart, setDragStart] = useState(null);
  const [swipeDirection, setSwipeDirection] = useState("");
  const [matchStory, setMatchStory] = useState(null);

  const [form, setForm] = useState({
    title: "",
    author: "",
    genre: "Romance",
    description: "",
    link: "",
    cover: ""
  });

  const [editingStoryId, setEditingStoryId] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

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
    "For You",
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

  const likedGenreCounts = liked.reduce((counts, storyId) => {
    const likedStory = stories.find(story => story.id === storyId);
    if (likedStory?.genre) counts[likedStory.genre] = (counts[likedStory.genre] || 0) + 1;
    return counts;
  }, {});
  const preferredGenres = Object.keys(likedGenreCounts).sort((a, b) => likedGenreCounts[b] - likedGenreCounts[a]);

  const availableStories = stories
    .filter(story =>
      !liked.includes(story.id) &&
      !viewed.includes(story.id) &&
      (genre === "All" || genre === "For You" || story.genre === genre)
    )
    .sort((a, b) => {
      if (genre !== "For You" || preferredGenres.length === 0) return 0;
      const aRank = preferredGenres.indexOf(a.genre);
      const bRank = preferredGenres.indexOf(b.genre);
      return (aRank === -1 ? 999 : aRank) - (bRank === -1 ? 999 : bRank);
    });

  const currentStory = availableStories[0];

  const savedStories = stories.filter(story =>
    liked.includes(story.id)
  );

  const viewedStories = stories.filter(story =>
    viewed.includes(story.id)
  );

  function skipStory(story) {
    if (!story) return;
    setSwipeDirection("left");
    setTimeout(() => {
      setViewed(prev => [...new Set([...prev, story.id])]);
      setSwipeDirection("");
    }, 140);
  }

  function likeStory(story) {
    if (!story) return;
    setSwipeDirection("right");
    setTimeout(() => {
      setLiked(prev => [...new Set([...prev, story.id])]);
      setMatchStory(story);
      setSwipeDirection("");
    }, 140);
  }

  function handlePointerDown(e) {
    setDragStart(e.clientX);
  }

  function handlePointerUp(e) {
    if (dragStart === null || !currentStory) return;
    const distance = e.clientX - dragStart;
    if (distance > 75) likeStory(currentStory);
    else if (distance < -75) skipStory(currentStory);
    setDragStart(null);
  }

  function updateForm(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function publishStory(e) {
    e.preventDefault();

    if (!form.title.trim() || !form.author.trim() || !form.link.trim()) {
      setNotice("Please fill in the required fields");
      return;
    }

    let coverUrl = form.cover.trim();

    if (coverFile) {
      const safeName = coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${user.id}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("story-covers")
        .upload(filePath, coverFile, { upsert: false });

      if (uploadError) {
        console.error("Cover upload error:", uploadError);
        setNotice("Couldn't upload cover image: " + uploadError.message);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("story-covers")
        .getPublicUrl(filePath);

      coverUrl = publicUrlData.publicUrl;
    }

    const storyDetails = {
      title: form.title.trim(),
      author_name: form.author.trim(),
      genre: form.genre,
      description: form.description.trim(),
      cover_url: coverUrl || "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900",
      pratilipi_url: form.link.trim()
    };

    if (editingStoryId) {
      const { data, error } = await supabase
        .from("stories")
        .update(storyDetails)
        .eq("id", editingStoryId)
        .eq("author_id", user.id)
        .select()
        .single();

      if (error) {
        console.error("Edit error:", error);
        setNotice("Couldn't update story: " + error.message);
        return;
      }

      const updatedStory = {
        id: data.id,
        author_id: data.author_id,
        title: data.title,
        author: data.author_name,
        genre: data.genre,
        description: data.description || "",
        cover: data.cover_url || "",
        link: data.pratilipi_url || "",
        chapters: 1,
        reads: "New"
      };

      setStories(prev => prev.map(story =>
        story.id === editingStoryId ? updatedStory : story
      ));
      setNotice("Story updated successfully! ✨");
    } else {
      const { data, error } = await supabase
        .from("stories")
        .insert({
          author_id: user.id,
          ...storyDetails
        })
        .select()
        .single();

      if (error) {
        console.error("Publish error:", error);
        setNotice("Couldn't publish story: " + error.message);
        return;
      }

      const newStory = {
        id: data.id,
        author_id: data.author_id,
        title: data.title,
        author: data.author_name,
        genre: data.genre,
        description: data.description || "",
        cover: data.cover_url || "",
        link: data.pratilipi_url || "",
        chapters: 1,
        reads: "New"
      };

      setStories(prev => [newStory, ...prev]);
      setNotice("Your story is now saved permanently! ✨");
    }

    cancelEdit();
    setGenre("All");
    setActiveTab("myStories");
  }

  function startEdit(story) {
    setEditingStoryId(story.id);
    setCoverFile(null);
    setForm({
      title: story.title || "",
      author: story.author || "",
      genre: story.genre || "Romance",
      description: story.description || "",
      link: story.link || "",
      cover: story.cover || ""
    });
    setNotice("Editing your story");
    setActiveTab("publish");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingStoryId(null);
    setCoverFile(null);
    setForm({
      title: "",
      author: "",
      genre: "Romance",
      description: "",
      link: "",
      cover: ""
    });
  }

  async function deleteStory(story) {
    if (!window.confirm(`Delete "${story.title}" permanently? This cannot be undone.`)) return;

    const { error } = await supabase
      .from("stories")
      .delete()
      .eq("id", story.id)
      .eq("author_id", user.id);

    if (error) {
      console.error("Delete error:", error);
      setNotice("Couldn't delete story: " + error.message);
      return;
    }

    setStories(prev => prev.filter(item => item.id !== story.id));
    setLiked(prev => prev.filter(item => item !== story.id));
    setViewed(prev => prev.filter(item => item !== story.id));
    if (editingStoryId === story.id) cancelEdit();
    setNotice("Story deleted");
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
            className={`nav-item ${(activeTab === item.id || (item.id === "profile" && ["myStories", "publish"].includes(activeTab))) ? "active" : ""}`}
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
             activeTab === "myStories" ? "My stories" :
             activeTab === "publish" ? (editingStoryId ? "Edit story" : "Publish a story") :
             "Author studio"}
          </div>

          <button
            className="publish-top-button"
            onClick={() => { cancelEdit(); setActiveTab("publish"); }}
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
                  <span>{genre === "For You" ? "PICKED FOR YOU" : genre === "All" ? "ALL STORIES" : `IN ${genre.toUpperCase()}`}</span>
                  <span>{availableStories.length} STORIES LEFT</span>
                </div>

                <div
                  className={`discovery-card ${swipeDirection ? `swipe-${swipeDirection}` : ""}`}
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
                  Swipe right to save · Swipe left to pass · Your picks shape For You
                </p>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">✧</div>
                <h2>You're all caught up!</h2>
                <p>You've seen all available stories here. Try another genre or check back when new stories arrive.</p>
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
              <p>Your creator space — manage your work or publish something new.</p>
            </div>

            <div className="studio-stats">
              <div><strong>{stories.filter(story => story.author_id === user.id).length}</strong><span>Published here</span></div>
              <div><strong>{liked.length}</strong><span>Saved stories</span></div>
              <div><strong>{viewed.length}</strong><span>Viewed stories</span></div>
            </div>

            <div className="studio-actions" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px", marginTop: "24px" }}>
              <button type="button" className="studio-action-card" onClick={() => setActiveTab("myStories")} style={{ textAlign: "left", padding: "24px", borderRadius: "18px", border: "1px solid var(--border, rgba(255,255,255,.12))", background: "var(--surface, rgba(255,255,255,.04))", color: "inherit", cursor: "pointer" }}>
                <div style={{ fontSize: "28px", marginBottom: "10px" }}>▣</div>
                <h3>My Stories</h3>
                <p>View, edit, or delete the stories you've published.</p>
                <strong>Manage stories →</strong>
              </button>
              <button type="button" className="studio-action-card" onClick={() => { cancelEdit(); setActiveTab("publish"); }} style={{ textAlign: "left", padding: "24px", borderRadius: "18px", border: "1px solid var(--border, rgba(255,255,255,.12))", background: "var(--surface, rgba(255,255,255,.04))", color: "inherit", cursor: "pointer" }}>
                <div style={{ fontSize: "28px", marginBottom: "10px" }}>✦</div>
                <h3>Publish a Story</h3>
                <p>Share a new Pratilipi story with the StorySwipe community.</p>
                <strong>Create a story →</strong>
              </button>
            </div>
          </section>
        )}

        {activeTab === "myStories" && (
          <section className="page-section studio-section">
            <div className="page-heading">
              <div className="eyebrow">YOUR CREATIONS</div>
              <h2>My <span>Stories.</span></h2>
              <p>Manage everything you've published on StorySwipe.</p>
            </div>
            <button type="button" className="small-secondary" onClick={() => setActiveTab("profile")}>← Back to My Studio</button>
            <button type="button" className="primary-button" style={{ margin: "16px 0" }} onClick={() => { cancelEdit(); setActiveTab("publish"); }}>+ Publish a new story</button>
            {stories.filter(story => story.author_id === user.id).length > 0 ? (
              <div className="story-list">
                {stories.filter(story => story.author_id === user.id).map(story => (
                  <div className="story-list-item" key={story.id}>
                    <img className="list-cover" src={story.cover} alt={story.title} />
                    <div className="list-info">
                      <span className="genre-label">{story.genre}</span>
                      <h3>{story.title}</h3>
                      <p className="list-author">by {story.author}</p>
                      <div className="list-actions">
                        <button type="button" className="small-primary" onClick={() => startEdit(story)}>✏️ Edit</button>
                        <button type="button" className="small-secondary" onClick={() => deleteStory(story)}>🗑️ Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state"><p>You haven't published any stories yet.</p></div>
            )}
          </section>
        )}

        {activeTab === "publish" && (
          <section className="page-section studio-section">
            <div className="page-heading">
              <div className="eyebrow">SHARE YOUR WORK</div>
              <h2>{editingStoryId ? "Edit your " : "Publish a "}<span>story.</span></h2>
              <p>Give readers a new story to fall in love with.</p>
            </div>
            <button type="button" className="small-secondary" onClick={() => { cancelEdit(); setActiveTab("myStories"); }}>← Back to My Stories</button>
            <form className="publish-form" onSubmit={publishStory}>
              <div className="form-title">
                <div className="form-icon">✦</div>
                <div>
                  <h3>{editingStoryId ? 'Edit your story' : 'Publish a story'}</h3>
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

              <div className="cover-options">
                <label>
                  Cover image URL (optional)
                  <input
                    name="cover"
                    type="url"
                    value={form.cover}
                    onChange={updateForm}
                    placeholder="Paste an image link here"
                  />
                </label>

                <label>
                  Or choose an image file
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  />
                  <span className="form-note">
                    On mobile, choose from your gallery. Some devices may also offer the camera.
                  </span>
                </label>
              </div>

              {(coverFile || form.cover) && (
                <div className="cover-preview">
                  <img
                    src={coverFile ? URL.createObjectURL(coverFile) : form.cover}
                    alt="Cover preview"
                  />
                  <span>{coverFile ? coverFile.name : "URL cover preview"}</span>
                  {coverFile && (
                    <button type="button" className="small-secondary" onClick={() => setCoverFile(null)}>
                      Remove selected file (use URL instead)
                    </button>
                  )}
                </div>
              )}

              <button type="submit" className="primary-button publish-submit">
                {editingStoryId ? "Save Changes ✦" : "Publish to Discover ✦"}
              </button>

              {editingStoryId && (
                <button type="button" className="small-secondary" onClick={() => { cancelEdit(); setActiveTab("myStories"); }}>
                  Cancel editing
                </button>
              )}

              <p className="form-note">
                Your story and cover image are saved to your StorySwipe account.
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
            className={(activeTab === item.id || (item.id === "profile" && ["myStories", "publish"].includes(activeTab))) ? "mobile-active" : ""}
            onClick={() => setActiveTab(item.id)}
          >
            <span>{item.icon}</span>
            <small>{item.label}</small>
          </button>
        ))}
      </nav>

      {matchStory && (
        <div className="story-match-backdrop" role="dialog" aria-modal="true" aria-label="Story saved">
          <div className="story-match-card">
            <div className="match-spark">✦ ♥ ✦</div>
            <div className="match-eyebrow">A STORY CAUGHT YOUR EYE</div>
            <h2>It's a match!</h2>
            <p>You saved <strong>{matchStory.title}</strong> to your Wishlist.</p>
            <div className="match-cover-wrap">
              <img src={matchStory.cover} alt={matchStory.title} />
              <div><strong>{matchStory.title}</strong><span>by {matchStory.author}</span></div>
            </div>
            <div className="match-actions">
              <button className="primary-button" onClick={() => { window.open(matchStory.link, "_blank", "noopener,noreferrer"); setMatchStory(null); }}>Read on Pratilipi ↗</button>
              <button className="small-secondary" onClick={() => setMatchStory(null)}>Keep discovering</button>
            </div>
          </div>
        </div>
      )}
      <style>{`
        .discovery-card { transition: transform .18s ease, opacity .18s ease; touch-action: pan-y; }
        .discovery-card.swipe-left { transform: translateX(-55px) rotate(-5deg); opacity: .25; }
        .discovery-card.swipe-right { transform: translateX(55px) rotate(5deg); opacity: .25; }
        .story-match-backdrop { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 20px; background: rgba(8,5,18,.78); backdrop-filter: blur(12px); }
        .story-match-card { width: min(430px, 100%); padding: 28px; border-radius: 26px; border: 1px solid rgba(255,255,255,.13); background: linear-gradient(145deg, #25183b, #130e20); color: #fff; text-align: center; box-shadow: 0 24px 80px rgba(0,0,0,.45); animation: match-pop .24s ease-out; }
        .match-spark { font-size: 25px; color: #f3a6d5; margin-bottom: 10px; }
        .match-eyebrow { font-size: 11px; letter-spacing: 2px; opacity: .65; }
        .story-match-card h2 { font-size: 34px; margin: 7px 0 8px; }
        .story-match-card p { opacity: .82; margin: 0 0 18px; }
        .match-cover-wrap { display: flex; align-items: center; gap: 14px; text-align: left; padding: 12px; border-radius: 16px; background: rgba(255,255,255,.07); margin-bottom: 20px; }
        .match-cover-wrap img { width: 68px; height: 86px; object-fit: cover; border-radius: 10px; }
        .match-cover-wrap div { display: flex; flex-direction: column; gap: 5px; }
        .match-cover-wrap span { opacity: .7; font-size: 13px; }
        .match-actions { display: grid; gap: 10px; }
        .match-actions button { width: 100%; }
        @keyframes match-pop { from { opacity: 0; transform: scale(.94) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        @media (prefers-reduced-motion: reduce) { .discovery-card, .story-match-card { transition: none; animation: none; } }
      `}</style>
      {notice && <div className="toast">{notice}</div>}

    </div>
  );
}

export default App;
