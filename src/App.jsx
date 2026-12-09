import { useEffect, useRef, useState } from 'react'

import './App.css'
import { getGenres, getTrending } from './api/tmdb'
import MovieCard from './components/MovieList/MovieCard'
import MovieDetails from './components/MovieDetails/MovieDetails'
import Navbar from './components/navbar/navbar'
import MovieList from './components/MovieList/MovieList'

const readStoredItems = (key) => {
  try {
    const storedItems = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(storedItems) ? storedItems : []
  } catch (error) {
    console.error(`Unable to read ${key}:`, error)
    return []
  }
}

const App = () => {
  const [selectedMedia, setSelectedMedia] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const id = Number(params.get('id'))
    const mediaType = params.get('media')

    return id > 0 && (mediaType === 'movie' || mediaType === 'tv')
      ? { id, media_type: mediaType }
      : null
  })
  const [featuredMedia, setFeaturedMedia] = useState(null)
  const [genres, setGenres] = useState([])
  const [tvGenres, setTvGenres] = useState([])
  const [selectedGenre, setSelectedGenre] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [favorites, setFavorites] = useState(() => readStoredItems('moviemaniac-favorites'))
  const [movieList, setMovieList] = useState(() => readStoredItems('moviespace-custom-list'))
  const [userReviews, setUserReviews] = useState(() => readStoredItems('moviespace-reviews'))
  const [sparkleTrailEnabled, setSparkleTrailEnabled] = useState(false)
  const [sparkles, setSparkles] = useState([])
  const lastSparkleAt = useRef(0)
  const sparkleId = useRef(0)

  useEffect(() => {
    const controller = new AbortController()

    getTrending(controller.signal)
      .then((data) => setFeaturedMedia(data.results?.[0] ?? null))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Unable to load the featured movie:', error)
        }
      })

    getGenres(controller.signal)
      .then((data) => setGenres(data.genres ?? []))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Unable to load movie genres:', error)
        }
      })

    getGenres(controller.signal, 'tv')
      .then((data) => setTvGenres(data.genres ?? []))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Unable to load TV genres:', error)
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('moviemaniac-favorites', JSON.stringify(favorites))
    } catch (error) {
      console.error('Unable to save favourite movies:', error)
    }
  }, [favorites])

  useEffect(() => {
    try {
      localStorage.setItem('moviespace-custom-list', JSON.stringify(movieList))
    } catch (error) {
      console.error('Unable to save the ReelSpace list:', error)
    }
  }, [movieList])

  useEffect(() => {
    try {
      localStorage.setItem('moviespace-reviews', JSON.stringify(userReviews))
    } catch (error) {
      console.error('Unable to save ReelSpace reviews:', error)
    }
  }, [userReviews])

  const updateMediaUrl = (media) => {
    const url = new URL(window.location.href)
    url.searchParams.set('media', media.media_type || 'movie')
    url.searchParams.set('id', String(media.id))
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }

  const clearMediaUrl = () => {
    const url = new URL(window.location.href)
    url.searchParams.delete('media')
    url.searchParams.delete('id')
    window.history.replaceState(null, '', `${url.pathname}${url.search}#home`)
  }

  const openMedia = (media) => {
    const nextMedia = {
      ...media,
      media_type: media.media_type || 'movie',
    }
    updateMediaUrl(nextMedia)
    setSelectedMedia({
      ...nextMedia,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeDetails = () => {
    setSelectedMedia(null)
    clearMediaUrl()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleFavorite = (media) => {
    const mediaType = media.media_type || 'movie'

    setFavorites((current) => {
      const exists = current.some(
        (favorite) => favorite.id === media.id && favorite.media_type === mediaType,
      )

      return exists
        ? current.filter(
            (favorite) =>
              favorite.id !== media.id || favorite.media_type !== mediaType,
          )
        : [...current, { ...media, media_type: mediaType }]
    })
  }

  const isFavorite = (media) =>
    favorites.some(
      (favorite) =>
        favorite.id === media.id &&
        favorite.media_type === (media.media_type || 'movie'),
    )

  const toggleMovieList = (media) => {
    const mediaType = media.media_type || 'movie'

    setMovieList((current) => {
      const exists = current.some(
        (item) => item.id === media.id && item.media_type === mediaType,
      )

      return exists
        ? current.filter((item) => item.id !== media.id || item.media_type !== mediaType)
        : [...current, { ...media, media_type: mediaType }]
    })
  }

  const isInMovieList = (media) =>
    movieList.some(
      (item) =>
        item.id === media.id &&
        item.media_type === (media.media_type || 'movie'),
    )

  const addUserReview = (review) => {
    setUserReviews((current) => [review, ...current])
  }

  const handleSearch = (query) => {
    const trimmedQuery = query.trim()
    setSearchQuery(trimmedQuery)
    setSelectedMedia(null)
    setSelectedGenre(null)
    clearMediaUrl()
    if (trimmedQuery) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const openRandomMedia = async () => {
    try {
      const data = await getTrending()
      const choices = data.results ?? []
      if (choices.length) {
        openMedia(choices[Math.floor(Math.random() * choices.length)])
      }
    } catch (error) {
      console.error('Unable to load a random movie:', error)
    }
  }

  const handlePointerMove = (event) => {
    if (!sparkleTrailEnabled || event.pointerType !== 'mouse') {
      return
    }

    const now = performance.now()
    if (now - lastSparkleAt.current < 65) {
      return
    }
    lastSparkleAt.current = now
    sparkleId.current += 1
    setSparkles((current) => [
      ...current.slice(-8),
      { id: sparkleId.current, x: event.clientX, y: event.clientY },
    ])
  }

  const removeSparkle = (id) => {
    setSparkles((current) => current.filter((sparkle) => sparkle.id !== id))
  }

  if (selectedMedia) {
    return (
      <div className="app" onPointerMove={handlePointerMove}>
        <Navbar
          isDetails
          onHome={closeDetails}
          onSearch={handleSearch}
          onRandomMedia={openRandomMedia}
          isFavoriteCount={favorites.length}
          sparkleTrailEnabled={sparkleTrailEnabled}
          onSparkleTrailToggle={() => setSparkleTrailEnabled((enabled) => !enabled)}
        />
        <MovieDetails
          key={`${selectedMedia.media_type}-${selectedMedia.id}`}
          movie={selectedMedia}
          mediaType={selectedMedia.media_type}
          onBack={closeDetails}
          onMovieSelect={openMedia}
          isFavorite={isFavorite(selectedMedia)}
          favorites={favorites}
          onFavoriteToggle={toggleFavorite}
          reviews={userReviews}
          onReviewSubmit={addUserReview}
          isInMovieList={isInMovieList(selectedMedia)}
          onMovieListToggle={toggleMovieList}
        />
        {sparkles.map((sparkle) => (
          <span
            className="sparkle_trail"
            key={sparkle.id}
            style={{ left: sparkle.x, top: sparkle.y }}
            onAnimationEnd={() => removeSparkle(sparkle.id)}
            aria-hidden="true"
          >
            ✦
          </span>
        ))}
      </div>
    )
  }

  const featuredTitle =
    featuredMedia?.title || featuredMedia?.name || 'A softer kind of midnight'
  const featuredBackdrop = featuredMedia?.backdrop_path
    ? `https://image.tmdb.org/t/p/original${featuredMedia.backdrop_path}`
    : ''
  const featuredGenre = (featuredMedia?.media_type === 'tv' ? tvGenres : genres).find(
    (genre) => genre.id === featuredMedia?.genre_ids?.[0],
  )

  return (
    <div className="app" onPointerMove={handlePointerMove}>
      <Navbar
        onSearch={handleSearch}
        onHome={() => handleSearch('')}
        onRandomMedia={openRandomMedia}
        isFavoriteCount={favorites.length}
        sparkleTrailEnabled={sparkleTrailEnabled}
        onSparkleTrailToggle={() => setSparkleTrailEnabled((enabled) => !enabled)}
      />
      <main>
        <section
          id="home"
          className="featured"
          style={
            featuredBackdrop
              ? { '--featured-backdrop': `url(${featuredBackdrop})` }
              : undefined
          }
        >
          <div className="featured_content">
            <p className="eyebrow"><span className="pixel_bullet" /> YOUR MOVIE PROFILE</p>
            <h1>
              {featuredMedia ? (
                featuredTitle
              ) : 'Your next favorite is waiting...'}
            </h1>
            <div className="featured_badges">
              {featuredGenre && <span className="pixel_badge">{featuredGenre.name}</span>}
              {featuredMedia?.vote_average > 0 && (
                <span className="pixel_badge badge_lavender">
                  <span aria-hidden="true">★</span> {featuredMedia.vote_average.toFixed(1)}
                </span>
              )}
              {featuredMedia && (
                <span className="featured_year">
                  {(featuredMedia.release_date || featuredMedia.first_air_date || '').slice(0, 4)}
                </span>
              )}
            </div>
            <p className="featured_copy">
              {featuredMedia?.overview ||
                'Find the stories you love beneath a sky full of pink pixel stars.'}
            </p>
            {featuredMedia && (
              <button
                type="button"
                className="primary_button"
                onClick={() => openMedia(featuredMedia)}
              >
                <span aria-hidden="true">▶</span> Step into the story
              </button>
            )}
          </div>
          {featuredMedia?.poster_path && (
            <button
              type="button"
              className="featured_poster_button"
              onClick={() => openMedia(featuredMedia)}
              aria-label={`View ${featuredTitle}`}
            >
              <img
                className="featured_poster"
                src={`https://image.tmdb.org/t/p/w500${featuredMedia.poster_path}`}
                alt=""
              />
              <span className="featured_poster_caption">
                <span>NOW SHOWING</span>
                <strong>{featuredTitle}</strong>
              </span>
            </button>
          )}
          <span className="pixel_moon" aria-hidden="true" />
          <span className="pixel_star star_one" aria-hidden="true" />
          <span className="pixel_star star_two" aria-hidden="true" />
          <span className="pixel_star star_three" aria-hidden="true" />
          <span className="pixel_cloud" aria-hidden="true" />
          <span className="hero_butterfly" aria-hidden="true" />
          <span className="chrome_orbit" aria-hidden="true" />
          <span className="hero_scanline" aria-hidden="true" />
        </section>

        <div className="catalogue" id="movies">
          <div className="catalogue_intro">
            <p className="eyebrow">WELCOME TO YOUR MOVIE PROFILE</p>
            <h2>☆ Your ReelSpace</h2>
          </div>

          {searchQuery && (
            <MovieList
              key={searchQuery}
              type="search"
              title={`Search results for “${searchQuery}”`}
              query={searchQuery}
              layout="grid"
              onMovieSelect={openMedia}
              onFavoriteToggle={toggleFavorite}
              isFavorite={isFavorite}
            />
          )}

          {!searchQuery && (
            <>
              <MovieList
                type="trending"
                title="Trending Now"
                subtitle="The stories everyone is talking about"
                mediaType="all"
                onMovieSelect={openMedia}
                onFavoriteToggle={toggleFavorite}
                isFavorite={isFavorite}
              />
              <MovieList
                type="popular"
                title="Popular Movies"
                subtitle="Fresh picks for your watchlist"
                onMovieSelect={openMedia}
                onFavoriteToggle={toggleFavorite}
                isFavorite={isFavorite}
              />
              <MovieList
                type="top_rated"
                sectionId="top-rated"
                title="Top Rated"
                subtitle="Critic-loved, fan-approved"
                onMovieSelect={openMedia}
                onFavoriteToggle={toggleFavorite}
                isFavorite={isFavorite}
              />
              <MovieList
                type="upcoming"
                title="Coming Soon"
                subtitle="A little something to look forward to"
                onMovieSelect={openMedia}
                onFavoriteToggle={toggleFavorite}
                isFavorite={isFavorite}
              />
              <MovieList
                type="popular"
                sectionId="tv-shows"
                title="TV Shows"
                subtitle="One more episode, always"
                mediaType="tv"
                onMovieSelect={openMedia}
                onFavoriteToggle={toggleFavorite}
                isFavorite={isFavorite}
              />
            </>
          )}

          {!searchQuery && (
            <section id="genres" className="genre_section">
              <div className="section_heading">
                <div>
                  <p className="eyebrow">FIND YOUR FREQUENCY</p>
                  <h2>Browse by genre</h2>
                </div>
                <span className="pixel_divider" aria-hidden="true" />
              </div>
              <div className="genre_chips">
                {genres.map((genre) => (
                  <button
                    type="button"
                    key={genre.id}
                    className={`genre_chip${selectedGenre?.id === genre.id ? ' active' : ''}`}
                    onClick={() =>
                      setSelectedGenre((current) =>
                        current?.id === genre.id ? null : genre,
                      )
                    }
                    aria-pressed={selectedGenre?.id === genre.id}
                  >
                    {genre.name}
                  </button>
                ))}
              </div>
              {selectedGenre && (
                <MovieList
                  key={selectedGenre.id}
                  type="genre"
                  genreId={selectedGenre.id}
                  title={`${selectedGenre.name} after dark`}
                  layout="grid"
                  onMovieSelect={openMedia}
                  onFavoriteToggle={toggleFavorite}
                  isFavorite={isFavorite}
                />
              )}
            </section>
          )}

          {!searchQuery && (
            <section className="movie_list" id="favorites">
              <div className="movie_list_header">
                <div>
                  <h2 className="movie_list_heading">
                    Your Movie Universe <span className="heading_pixel">✦</span>
                  </h2>
                  <p className="section_subtitle">A personal constellation of favourites</p>
                </div>
              </div>
              {favorites.length ? (
                <div className="movie_cards movie_cards_grid">
                  {favorites.map((favorite) => (
                    <MovieCard
                      key={`${favorite.media_type}-${favorite.id}`}
                      movie={favorite}
                      mediaType={favorite.media_type}
                      isFavorite={isFavorite(favorite)}
                      onFavoriteToggle={toggleFavorite}
                      onSelect={openMedia}
                    />
                  ))}
                </div>
              ) : (
                <p className="list_message">Tap the heart on a film to add it to your universe.</p>
              )}
            </section>
          )}

          {!searchQuery && (
            <section className="movie_list" id="my-lists">
              <div className="movie_list_header">
                <div>
                  <h2 className="movie_list_heading">☆ My ReelSpace List</h2>
                  <p className="section_subtitle">Your personal late-night queue</p>
                </div>
              </div>
              {movieList.length ? (
                <div className="movie_cards movie_cards_grid">
                  {movieList.map((item) => (
                    <MovieCard
                      key={`${item.media_type}-${item.id}`}
                      movie={item}
                      mediaType={item.media_type}
                      isFavorite={isFavorite(item)}
                      onFavoriteToggle={toggleFavorite}
                      onSelect={openMedia}
                    />
                  ))}
                </div>
              ) : (
                <p className="list_message">No titles in this list yet. Add one from a movie profile.</p>
              )}
            </section>
          )}

          {!searchQuery && (
            <section className="movie_list home_reviews" id="reviews">
              <div className="movie_list_header">
                <div>
                  <h2 className="movie_list_heading">☆ Latest Reviews</h2>
                  <p className="section_subtitle">Notes from your ReelSpace wall</p>
                </div>
              </div>
              {userReviews.length ? (
                <div className="home_review_grid">
                  {userReviews.slice(0, 4).map((review) => (
                    <button
                      className="home_review_card"
                      type="button"
                      key={review.id}
                      onClick={() => openMedia({
                        id: review.movieId,
                        title: review.movieTitle,
                        poster_path: review.posterPath,
                        media_type: review.mediaType,
                      })}
                    >
                      <strong>{review.movieTitle}</strong>
                      <span className="home_review_stars">{'★'.repeat(review.rating)}{'☆'.repeat(10 - review.rating)}</span>
                      <span>{review.body}</span>
                      <small>by {review.reviewer} · {new Date(review.createdAt).toLocaleDateString()}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="list_message">Your review wall is quiet. Open a movie and leave the first note.</p>
              )}
            </section>
          )}
        </div>
      </main>
      <footer className="app_footer">
        <span><span className="brand_mark" aria-hidden="true">R</span> ReelSpace</span>
        <span>Made of stardust & cinema. Movie data by TMDB.</span>
      </footer>
      {sparkles.map((sparkle) => (
        <span
          className="sparkle_trail"
          key={sparkle.id}
          style={{ left: sparkle.x, top: sparkle.y }}
          onAnimationEnd={() => removeSparkle(sparkle.id)}
          aria-hidden="true"
        >
          ✦
        </span>
      ))}
    </div>
  )
}

export default App
