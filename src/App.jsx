import "./App.css";
import React, { useEffect, useState, useCallback, useMemo } from "react";

/**
 * Main application component for XPosts - a blog post management system
 * Features:
 * - Display paginated posts
 * - Add new posts
 * - Search functionality
 * - Error handling and loading states
 */
function App() {
  // ==================== STATE MANAGEMENT ====================

  /** @type {Array<Object>} Array of post objects from the API */
  const [posts, setPosts] = useState([]);

  /** @type {Object} Form data for creating new posts */
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    user_id: 1,
  });

  /** @type {string} Search query for filtering posts */
  const [searchQuery, setSearchQuery] = useState("");

  /** @type {number} Current page number for pagination */
  const [currentPage, setCurrentPage] = useState(1);

  /** @type {boolean} Loading state for API operations */
  const [isLoading, setIsLoading] = useState(false);

  /** @type {string|null} Error message for failed operations */
  const [error, setError] = useState(null);

  // ==================== CONSTANTS ====================

  /** Number of posts to display per page */
  const POSTS_PER_PAGE = 3;

  /** Base API URL from environment variables */
  const API_BASE_URL = import.meta.env.VITE_API_URL;

  // ==================== API FUNCTIONS ====================

  /**
   * Fetches all posts from the API
   * @async
   * @function fetchPosts
   * @returns {Promise<Array>} Array of post objects
   * @throws {Error} When API request fails
   */
  const fetchPosts = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/api/posts`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const errorMessage = `Failed to fetch posts: ${err.message}`;
      setError(errorMessage);
      console.error(errorMessage, err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [API_BASE_URL]);

  /**
   * Creates a new post via API
   * @async
   * @function createPost
   * @param {Object} postData - The post data to create
   * @param {string} postData.title - Post title
   * @param {string} postData.body - Post content
   * @param {number} postData.user_id - User ID who created the post
   * @returns {Promise<boolean>} True if successful, false otherwise
   */
  const createPost = useCallback(
    async (postData) => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`${API_BASE_URL}/api/posts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(postData),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        return true;
      } catch (err) {
        const errorMessage = `Failed to create post: ${err.message}`;
        setError(errorMessage);
        console.error(errorMessage, err);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [API_BASE_URL]
  );

  // ==================== EVENT HANDLERS ====================

  /**
   * Handles form submission for creating new posts
   * @async
   * @function handleFormSubmit
   * @param {Event} event - Form submit event
   */
  const handleFormSubmit = useCallback(
    async (event) => {
      event.preventDefault();

      // Validate form data
      if (!formData.title.trim() || !formData.body.trim()) {
        setError("Title and body are required");
        return;
      }

      if (formData.user_id < 1) {
        setError("User ID must be a positive number");
        return;
      }

      // Create the post
      const success = await createPost(formData);

      if (success) {
        // Refresh posts list
        const updatedPosts = await fetchPosts();
        setPosts(updatedPosts);

        // Reset form
        setFormData({ title: "", body: "", user_id: 1 });
        setError(null);
      }
    },
    [formData, createPost, fetchPosts]
  );

  /**
   * Handles input changes in the form
   * @function handleFormInputChange
   * @param {Event} event - Input change event
   * @param {string} field - Field name to update
   */
  const handleFormInputChange = useCallback((event, field) => {
    const value =
      field === "user_id"
        ? parseInt(event.target.value) || 1
        : event.target.value;

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  /**
   * Handles search input changes
   * @function handleSearchChange
   * @param {Event} event - Input change event
   */
  const handleSearchChange = useCallback((event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1); // Reset to first page when searching
  }, []);

  /**
   * Handles pagination button clicks
   * @function handlePageChange
   * @param {number} pageNumber - Page number to navigate to
   */
  const handlePageChange = useCallback((pageNumber) => {
    setCurrentPage(pageNumber);
  }, []);

  // ==================== COMPUTED VALUES ====================

  /**
   * Filters posts based on search query
   * @type {Array<Object>} Filtered posts array
   */
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) return posts;

    const query = searchQuery.toLowerCase();
    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(query) ||
        post.body.toLowerCase().includes(query)
    );
  }, [posts, searchQuery]);

  /**
   * Calculates pagination values
   * @type {Object} Pagination data
   */
  const paginationData = useMemo(() => {
    const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE);
    const indexOfLastPost = currentPage * POSTS_PER_PAGE;
    const indexOfFirstPost = indexOfLastPost - POSTS_PER_PAGE;
    const currentPosts = filteredPosts.slice(indexOfFirstPost, indexOfLastPost);

    return {
      totalPages,
      currentPosts,
      hasPosts: currentPosts.length > 0,
    };
  }, [filteredPosts, currentPage, POSTS_PER_PAGE]);

  // ==================== EFFECTS ====================

  /**
   * Fetches posts on component mount
   */
  useEffect(() => {
    const loadPosts = async () => {
      const postsData = await fetchPosts();
      setPosts(postsData);
    };

    loadPosts();
  }, [fetchPosts]);

  // ==================== RENDER HELPERS ====================

  /**
   * Renders pagination buttons
   * @returns {JSX.Element} Pagination component
   */
  const renderPagination = () => {
    if (paginationData.totalPages <= 1) return null;

    return (
      <div className="pagination">
        {Array.from({ length: paginationData.totalPages }, (_, index) => {
          const pageNumber = index + 1;
          return (
            <button
              key={pageNumber}
              onClick={() => handlePageChange(pageNumber)}
              className={currentPage === pageNumber ? "active" : ""}
              disabled={isLoading}
            >
              {pageNumber}
            </button>
          );
        })}
      </div>
    );
  };

  /**
   * Renders error message if any
   * @returns {JSX.Element|null} Error message component
   */
  const renderError = () => {
    if (!error) return null;

    return (
      <div className="error-message">
        <p>{error}</p>
        <button onClick={() => setError(null)}>Dismiss</button>
      </div>
    );
  };

  // ==================== MAIN RENDER ====================

  return (
    <div className="container">
      <header>
        <h2>XPosts</h2>
        {isLoading && <div className="loading-indicator">Loading...</div>}
      </header>

      {renderError()}

      {/* Post Creation Form */}
      <section className="form-section">
        <h3>Add New Post</h3>
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <input
              type="text"
              placeholder="Post Title"
              value={formData.title}
              onChange={(e) => handleFormInputChange(e, "title")}
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <textarea
              placeholder="Post Content"
              value={formData.body}
              onChange={(e) => handleFormInputChange(e, "body")}
              required
              disabled={isLoading}
              rows={4}
            />
          </div>

          <div className="form-group">
            <input
              type="number"
              placeholder="User ID"
              value={formData.user_id}
              onChange={(e) => handleFormInputChange(e, "user_id")}
              required
              min={1}
              disabled={isLoading}
            />
          </div>

          <button type="submit" disabled={isLoading} className="submit-button">
            {isLoading ? "Adding..." : "Add Post"}
          </button>
        </form>
      </section>

      {/* Search Section */}
      <section className="search-section">
        <input
          type="text"
          placeholder="Search posts..."
          value={searchQuery}
          onChange={handleSearchChange}
          disabled={isLoading}
          className="search-input"
        />
      </section>

      {/* Posts Display */}
      <section className="posts-section">
        {paginationData.hasPosts ? (
          paginationData.currentPosts.map((post) => (
            <article key={post.id} className="post">
              <h3 className="post-title">{post.title}</h3>
              <p className="post-body">{post.body}</p>
              <div className="post-meta">
                <span className="post-user">User ID: {post.user_id}</span>
              </div>
            </article>
          ))
        ) : (
          <div className="no-posts">
            <p>
              {searchQuery
                ? `No posts found matching "${searchQuery}"`
                : "No posts available"}
            </p>
          </div>
        )}
      </section>

      {/* Pagination */}
      {renderPagination()}
    </div>
  );
}

export default App;
