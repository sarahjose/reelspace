import { useEffect, useMemo, useState } from 'react'
import './MovieList.css'
import MovieCard from './MovieCard'
import FilterGroup from './FilterGroup'
import {
    getMovies,
    getMoviesByGenre,
    getTrending,
    getTvShows,
    searchMedia,
} from '../../api/tmdb'

const MovieList = ({
    type,
    sectionId,
    title,
    subtitle,
    mediaType = 'movie',
    query,
    genreId,
    layout = 'row',
    onMovieSelect,
    onFavoriteToggle,
    isFavorite,
}) => {
    const [movies, setMovies] = useState([])
    const [minRating, setMinRating] = useState(0)
    const [sort, setSort] = useState({ by: 'default', order: 'asc' })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        const request = query
            ? searchMedia(query, controller.signal)
            : genreId
                ? getMoviesByGenre(genreId, controller.signal)
                : type === 'trending'
                    ? getTrending(controller.signal)
                    : mediaType === 'tv'
                        ? getTvShows(type, controller.signal)
                        : getMovies(type, controller.signal)

        request
            .then((data) => {
                const results = data.results ?? []
                setMovies(
                    query
                        ? results.filter((item) =>
                            item.media_type === 'movie' || item.media_type === 'tv',
                        )
                        : results,
                )
            })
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
    }, [type, mediaType, query, genreId])

    const visibleMovies = useMemo(() => {
        const filtered = movies.filter((movie) => movie.vote_average >= minRating)

        if (sort.by === 'default') {
            return filtered
        }

        return [...filtered].sort((first, second) => {
            const firstValue =
                sort.by === 'release_date'
                    ? first.release_date || first.first_air_date || ''
                    : first[sort.by] ?? ''
            const secondValue =
                sort.by === 'release_date'
                    ? second.release_date || second.first_air_date || ''
                    : second[sort.by] ?? ''
            const comparison =
                typeof firstValue === 'number' && typeof secondValue === 'number'
                    ? firstValue - secondValue
                    : String(firstValue).localeCompare(String(secondValue))

            return sort.order === 'asc' ? comparison : -comparison
        })
    }, [movies, minRating, sort])

    const handleSort = (event) => {
        const { name, value } = event.target
        setSort((previous) => ({ ...previous, [name]: value }))
    }
    
    return (
        <section className="movie_list" id={sectionId || type}>
            <header className="movie_list_header">
                <div>
                    <h2 className="movie_list_heading">
                        {title}
                        <span className="heading_pixel" aria-hidden="true">✦</span>
                    </h2>
                    {subtitle && <p className="section_subtitle">{subtitle}</p>}
                </div>
                <div className="movie_list_fs">
                    <FilterGroup 
                        minRating={minRating}
                        onRatingClick={(rating) =>
                            setMinRating((current) => current === rating ? 0 : rating)
                        }
                        ratings={[8, 7, 6]}
                    />
                    <select name="by" aria-label={`${title}: sort by`} onChange={handleSort} value={sort.by} className="movie_sorting">
                        <option value="default">Sort by</option>
                        <option value="release_date">Date</option>
                        <option value="vote_average">Rating</option>
                    </select>

                    <select name="order" aria-label={`${title}: sort direction`} onChange={handleSort} value={sort.order} className="movie_sorting">
                        <option value="asc">Ascending</option>
                        <option value="desc">Descending</option>
                    </select>

                </div>
            </header>
            {loading && <p className="list_message">Loading movies…</p>}
            {error && <p className="list_message list_error" role="status">Couldn’t load movies: {error}</p>}
            {!loading && !error && visibleMovies.length === 0 && (
                <p className="list_message">No movies match this rating.</p>
            )}
            <div className={`movie_cards${layout === 'grid' ? ' movie_cards_grid' : ''}`}>
                {visibleMovies.map((movie) => (
                    <MovieCard
                        key={movie.id}
                        movie={movie}
                        mediaType={movie.media_type || mediaType}
                        onSelect={onMovieSelect}
                        isFavorite={isFavorite?.(movie)}
                        onFavoriteToggle={onFavoriteToggle}
                    />
                ))}
            </div>
        </section>
    )
}

export default MovieList