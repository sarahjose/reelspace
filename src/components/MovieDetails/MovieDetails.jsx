import { useEffect, useMemo, useState } from 'react'

import './MovieDetails.css'
import { getMediaDetails } from '../../api/tmdb'
import MovieCard from '../MovieList/MovieCard'

const formatDate = (date) => {
  if (!date) return 'Date unknown'
  const parsedDate = new Date(date)
  return Number.isNaN(parsedDate.getTime())
    ? 'Date unknown'
    : parsedDate.toLocaleDateString()
}

const MovieDetails = ({
  movie,
  mediaType = 'movie',
  onBack,
  onMovieSelect,
  isFavorite,
  favorites = [],
  onFavoriteToggle,
  reviews = [],
  onReviewSubmit,
  isInMovieList = false,
  onMovieListToggle,
}) => {
  const [details, setDetails] = useState(movie)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [shareStatus, setShareStatus] = useState('')
  const [reviewStatus, setReviewStatus] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    getMediaDetails(mediaType, movie.id, controller.signal)
      .then(setDetails)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [movie.id, mediaType])

  const title =
    details.title || details.name || details.original_title || details.original_name || 'Untitled'
  const releaseDate = details.release_date || details.first_air_date
  const runtime = details.runtime || details.episode_run_time?.[0]
  const genres = details.genres?.map((genre) => genre.name) ?? []
  const director = details.credits?.crew?.find((person) => person.job === 'Director')?.name
  const soundtrack = details.credits?.crew?.find((person) =>
    ['Original Music Composer', 'Composer', 'Music'].includes(person.job),
  )?.name
  const cast = details.credits?.cast ?? []
  const recommendations = details.recommendations?.results ?? []
  const tmdbReviews = details.reviews?.results ?? []
  const movieReviews = useMemo(
    () =>
      reviews.filter(
        (review) => review.movieId === details.id && review.mediaType === mediaType,
      ),
    [reviews, details.id, mediaType],
  )
  const shareUrl = useMemo(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('media', mediaType)
    url.searchParams.set('id', String(details.id))
    return url.toString()
  }, [details.id, mediaType])
  const backdrop = details.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${details.backdrop_path}`
    : ''
  const poster = details.poster_path
    ? `https://image.tmdb.org/t/p/w342${details.poster_path}`
    : ''
  const profileItems = [
    ...cast.slice(0, 4).map((person) => ({
      id: `cast-${person.id}`,
      name: person.name,
      detail: person.character || 'Cast member',
      image: person.profile_path
        ? `https://image.tmdb.org/t/p/w185${person.profile_path}`
        : '',
      kind: 'CAST',
    })),
    ...recommendations.slice(0, 4).map((item) => ({
      id: `similar-${item.id}`,
      name: item.title || item.name || 'Related title',
      detail: 'Open related title',
      image: item.poster_path
        ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
        : '',
      kind: 'SIMILAR',
      media: item,
    })),
  ].slice(0, 8)

  const copyShareUrl = async () => {
    if (!navigator.clipboard?.writeText) {
      setShareStatus('Clipboard access is unavailable. Select the URL above to copy it.')
      return
    }

    try {
      await navigator.clipboard.writeText(shareUrl)
      setShareStatus('Link copied to your clipboard!')
    } catch (copyError) {
      console.error('Unable to copy the movie link:', copyError)
      setShareStatus('Could not copy automatically. Select the URL above to copy it.')
    }
  }

  const recommendMovie = async () => {
    if (!navigator.share) {
      await copyShareUrl()
      return
    }

    try {
      await navigator.share({ title, text: `Check out ${title} on ReelSpace`, url: shareUrl })
      setShareStatus('Movie recommendation shared!')
    } catch (shareError) {
      if (shareError.name !== 'AbortError') {
        console.error('Unable to share the movie:', shareError)
        setShareStatus('Could not share automatically. Use the share link below.')
      }
    }
  }

  const handleReviewSubmit = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const body = String(formData.get('review') || '').trim()
    const reviewer = String(formData.get('reviewer') || '').trim()
    const rating = Number(formData.get('rating'))

    if (!body || !reviewer || rating < 1 || rating > 10) {
      setReviewStatus('Add your name, a rating, and a review before posting.')
      return
    }

    const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
    onReviewSubmit?.({
      id,
      movieId: details.id,
      mediaType,
      movieTitle: title,
      posterPath: details.poster_path || '',
      reviewer,
      rating,
      body,
      createdAt: new Date().toISOString(),
    })
    event.currentTarget.reset()
    setReviewStatus('Your review is on the wall!')
  }

  const tmdbScore = details.vote_average > 0
    ? `${details.vote_average.toFixed(1)} / 10`
    : 'Not rated yet'

  return (
    <main className="movie_detail_page">
      <header
        className="detail_title_bar"
        style={backdrop ? { '--detail-backdrop': `url(${backdrop})` } : undefined}
      >
        <button type="button" className="back_button" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to movies
        </button>
        <div className="detail_title_copy">
          <p className="eyebrow"><span className="pixel_bullet" /> MOVIESPACE PROFILE</p>
          <h1>{title}</h1>
          <div className="detail_meta">
            {releaseDate && <span>{releaseDate.slice(0, 4)}</span>}
            {runtime > 0 && <span>{mediaType === 'tv' ? `${runtime} min / episode` : `${runtime} min`}</span>}
            <span className="detail_rating"><span aria-hidden="true">★</span> {tmdbScore}</span>
          </div>
        </div>
        <span className="detail_pixel_star detail_star_one" aria-hidden="true">✦</span>
        <span className="detail_pixel_star detail_star_two" aria-hidden="true">☆</span>
      </header>

      <div className="detail_profile_layout">
        <aside className="detail_sidebar">
          <section className="retro_box profile_box">
            <h2 className="retro_box_title">☆ Featured Movie</h2>
            <div className="profile_feature">
              {poster ? (
                <img className="profile_poster" src={poster} alt={`${title} poster`} />
              ) : (
                <div className="profile_poster poster_missing">NO POSTER</div>
              )}
              <div className="profile_stats">
                <strong className="profile_title">{title}</strong>
                <span>Current mood: {genres[0] || 'movie night'}</span>
                <span>Status: <b className="online_badge">ONLINE</b></span>
                <span>Currently watching: {title}</span>
                <span>TMDB score: {tmdbScore}</span>
              </div>
            </div>
          </section>

          <section className="retro_box actions_box">
            <h2 className="retro_box_title">☆ Movie Actions</h2>
            <div className="movie_actions">
              <button type="button" onClick={() => onFavoriteToggle({ ...details, media_type: mediaType })}>
                ☆ {isFavorite ? 'Remove from Watchlist' : 'Add to Watchlist'}
              </button>
              <a href="#review-rating">☆ Rate Movie</a>
              <a href="#review-body">☆ Write Review</a>
              <button type="button" onClick={recommendMovie}>☆ Recommend</button>
              <button type="button" onClick={copyShareUrl}>☆ Share Link</button>
              <button type="button" onClick={() => onMovieListToggle({ ...details, media_type: mediaType })}>
                ☆ {isInMovieList ? 'Remove from List' : 'Add to List'}
              </button>
            </div>
          </section>

          <section className="retro_box share_box">
            <h2 className="retro_box_title">☆ Share URL</h2>
            <label className="share_url_label" htmlFor="movie-share-url">Movie profile permalink:</label>
            <input
              id="movie-share-url"
              className="share_url_input"
              value={shareUrl}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            {shareStatus && <p className="action_feedback" role="status">{shareStatus}</p>}
          </section>

          <section className="retro_box specs_box">
            <h2 className="retro_box_title">☆ Movie Specs</h2>
            <table className="specs_table">
              <tbody>
                <tr><th>Director</th><td>{director || 'Not listed'}</td></tr>
                <tr><th>Genre</th><td>{genres.join(', ') || 'Not listed'}</td></tr>
                <tr><th>Release Year</th><td>{releaseDate?.slice(0, 4) || 'TBA'}</td></tr>
                <tr><th>Runtime</th><td>{runtime ? `${runtime} min` : 'Not listed'}</td></tr>
                <tr><th>Soundtrack</th><td>{soundtrack || 'Not listed in TMDB'}</td></tr>
              </tbody>
            </table>
          </section>
        </aside>

        <div className="detail_main_column">
          <section className="retro_box latest_reviews_box">
            <div className="retro_box_heading_row">
              <h2 className="retro_box_title">☆ Latest Reviews</h2>
              <a href="#comments">View All ↓</a>
            </div>
            {loading && <p className="detail_note">Checking the TMDB review feed...</p>}
            {!loading && tmdbReviews.length > 0 ? (
              <div className="tmdb_review_list">
                {tmdbReviews.slice(0, 3).map((review) => (
                  <article className="tmdb_review" key={review.id}>
                    <strong>{review.author || 'TMDB member'}</strong>
                    <span>{review.author_details?.rating ? `★ ${review.author_details.rating}/10` : 'Community review'}</span>
                    <p>{review.content}</p>
                  </article>
                ))}
              </div>
            ) : (
              !loading && <p className="detail_note">No TMDB reviews are posted for this title yet. Leave your own note below.</p>
            )}
          </section>

          <section className="retro_box about_box">
            <h2 className="retro_box_title">☆ About This Movie</h2>
            <h3>Plot Summary:</h3>
            <p>{details.overview || 'TMDB has not published a plot summary for this title yet.'}</p>
            <h3>Why You Should Watch It:</h3>
            <p>
              {genres.length
                ? `A ${genres.join(' / ')} pick with a TMDB audience score of ${tmdbScore}. Check out the trailer and decide if it belongs in your queue.`
                : `TMDB audience score: ${tmdbScore}. Check out the trailer and decide if it belongs in your queue.`}
            </p>
            {details.tagline && <blockquote>“{details.tagline}”</blockquote>}
          </section>

          {!!profileItems.length && (
            <section className="retro_box top_eight_box" id="related">
              <div className="retro_box_heading_row">
                <h2 className="retro_box_title">☆ Top 8 Cast & Similar Movies</h2>
                <span className="section_kicker">YOUR PROFILE GRID</span>
              </div>
              <div className="top_eight_grid">
                {profileItems.map((item) => {
                  const content = (
                    <>
                      <strong>{item.name}</strong>
                      {item.image
                        ? <img src={item.image} alt="" loading="lazy" />
                        : <span className="top_eight_placeholder">{item.name.slice(0, 1)}</span>}
                      <small>{item.kind === 'CAST' ? item.detail : item.kind}</small>
                      <span className="online_badge">{item.kind === 'CAST' ? 'FEATURED' : 'SIMILAR'}</span>
                    </>
                  )

                  return item.media ? (
                    <button
                      type="button"
                      className="top_eight_card"
                      key={item.id}
                      onClick={() => onMovieSelect({ ...item.media, media_type: mediaType })}
                    >
                      {content}
                    </button>
                  ) : (
                    <article className="top_eight_card" key={item.id}>{content}</article>
                  )
                })}
              </div>
            </section>
          )}

          <section className="retro_box trailer_section" aria-labelledby="trailer-heading">
            <div className="retro_box_heading_row">
              <h2 className="retro_box_title" id="trailer-heading">☆ Trailer / Preview</h2>
              {loading && <span className="section_kicker">Loading...</span>}
            </div>
            {error && <p className="detail_error" role="status">Movie details could not be loaded: {error}</p>}
            {details.videos?.results?.find((video) => video.site === 'YouTube' && video.type === 'Trailer') ? (
              <div className="trailer_player">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(details.videos.results.find((video) => video.site === 'YouTube' && video.type === 'Trailer').key)}?autoplay=1&mute=1&rel=0`}
                  title={`${title} official trailer`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            ) : (
              !loading && <p className="detail_note">No official YouTube trailer is available for this title.</p>
            )}
          </section>

          <section className="retro_box comments_box" id="comments">
            <div className="retro_box_heading_row">
              <h2 className="retro_box_title">☆ Comments / User Reviews</h2>
              <span className="section_kicker">{movieReviews.length} profile note{movieReviews.length === 1 ? '' : 's'}</span>
            </div>
            <form className="review_form" onSubmit={handleReviewSubmit}>
              <h3>Leave a review on the wall</h3>
              <div className="review_form_fields">
                <label>
                  Your screen name
                  <input name="reviewer" maxLength="36" placeholder="movie_fan_2004" required />
                </label>
                <label>
                  Your rating
                  <select name="rating" id="review-rating" defaultValue="8">
                    {Array.from({ length: 10 }, (_, index) => 10 - index).map((rating) => (
                      <option key={rating} value={rating}>{rating} / 10</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="review_body_label" htmlFor="review-body">Your comment</label>
              <textarea
                id="review-body"
                name="review"
                rows="4"
                maxLength="1200"
                placeholder="What did you think? Leave a note for the next person..."
                required
              />
              <div className="review_form_footer">
                <button className="retro_button" type="submit">Post to the wall ☆</button>
                {reviewStatus && <span className="action_feedback" role="status">{reviewStatus}</span>}
              </div>
            </form>

            <div className="comment_wall">
              {movieReviews.map((review) => (
                <article className="review_entry" key={review.id}>
                  <div className="review_avatar" aria-hidden="true">{review.reviewer.slice(0, 1).toUpperCase()}</div>
                  <div className="review_content">
                    <div className="review_meta">
                      <strong>{review.reviewer}</strong>
                      <span>{'★'.repeat(review.rating)}{'☆'.repeat(10 - review.rating)} · {review.rating}/10</span>
                    </div>
                    <p>{review.body}</p>
                    <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
                  </div>
                </article>
              ))}
              {!movieReviews.length && !tmdbReviews.length && (
                <p className="detail_note">No comments yet — your review can start the conversation.</p>
              )}
              {tmdbReviews.slice(0, 4).map((review) => (
                <article className="review_entry tmdb_comment" key={`tmdb-${review.id}`}>
                  <div className="review_avatar" aria-hidden="true">
                    {review.author?.slice(0, 1).toUpperCase() || 'T'}
                  </div>
                  <div className="review_content">
                    <div className="review_meta">
                      <strong>{review.author || 'TMDB member'}</strong>
                      <span>{review.author_details?.rating ? `★ ${review.author_details.rating}/10` : 'TMDB REVIEW'}</span>
                    </div>
                    <p>{review.content}</p>
                    <time dateTime={review.created_at}>{formatDate(review.created_at)}</time>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>

      {!!recommendations.length && (
        <section className="retro_box detail_recommendations" aria-labelledby="similar-heading">
          <div className="retro_box_heading_row">
            <h2 className="retro_box_title" id="similar-heading">☆ More titles for your list</h2>
            <span className="section_kicker">TMDB SUGGESTIONS</span>
          </div>
          <div className="movie_cards">
            {recommendations.slice(0, 8).map((recommendation) => (
              <MovieCard
                key={recommendation.id}
                movie={recommendation}
                mediaType={mediaType}
                onSelect={onMovieSelect}
                isFavorite={favorites.some(
                  (favorite) =>
                    favorite.id === recommendation.id &&
                    favorite.media_type === mediaType,
                )}
                onFavoriteToggle={onFavoriteToggle}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

export default MovieDetails
