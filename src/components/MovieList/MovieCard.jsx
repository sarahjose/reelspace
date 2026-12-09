import './MovieCard.css'

const MovieCard = ({
    movie,
    mediaType = movie.media_type || 'movie',
    onSelect,
    isFavorite = false,
    onFavoriteToggle,
}) => {
    const title = movie.title || movie.name || movie.original_title || movie.original_name
    const releaseYear = (movie.release_date || movie.first_air_date)?.slice(0, 4)

    return (
        <article className="movie_card">
            <button
                type="button"
                className="movie_card_open"
                onClick={() => onSelect({ ...movie, media_type: mediaType })}
                aria-label={`View details for ${title}`}
            >
                {movie.poster_path ? (
                    <img
                        src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                        alt=""
                        className="movie_poster"
                        loading="lazy"
                    />
                ) : (
                    <div className="movie_poster_placeholder">Poster unavailable</div>
                )}
                <div className="movie_details">
                    <span className="movie_kind">{mediaType === 'tv' ? 'SERIES' : 'FEATURE FILM'}</span>
                    <h3 className="movie_details_heading">{title}</h3>
                    <div className="movie_date_rate">
                        <p>{releaseYear || 'Release date TBA'}</p>
                        <p className="movie_rating">
                            <span aria-hidden="true">★</span>
                            {movie.vote_average?.toFixed(1) ?? '—'}
                        </p>
                    </div>
                    <span className="movie_card_cta">Open film <span aria-hidden="true">↗</span></span>
                </div>
            </button>
            {onFavoriteToggle && (
                <button
                    type="button"
                    className={`favorite_button${isFavorite ? ' is_favorite' : ''}`}
                    onClick={() => onFavoriteToggle({ ...movie, media_type: mediaType })}
                    aria-label={`${isFavorite ? 'Remove from' : 'Add to'} favourites: ${title}`}
                    aria-pressed={isFavorite}
                >
                    {isFavorite ? '♥' : '♡'}
                </button>
            )}
        </article>
    )
}
export default MovieCard