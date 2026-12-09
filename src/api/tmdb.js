const API_BASE_URL = 'https://api.themoviedb.org/3'
const API_KEY = '749f9f5a9ca7733a59c67f1b1b12dc5f'

const request = async (path, signal) => {
  const separator = path.includes('?') ? '&' : '?'
  const response = await fetch(
    `${API_BASE_URL}${path}${separator}api_key=${API_KEY}`,
    { signal },
  )
  const data = await response.json()

  if (!response.ok || data.success === false) {
    throw new Error(data.status_message || `TMDB request failed (${response.status})`)
  }

  return data
}

export const getMovies = (type, signal) =>
  request(`/movie/${type}`, signal)

export const getTrending = async (signal) => {
  const data = await request('/trending/all/day', signal)

  return {
    ...data,
    results: (data.results ?? []).filter(
      (item) => item.media_type === 'movie' || item.media_type === 'tv',
    ),
  }
}

export const getTvShows = (type = 'popular', signal) =>
  request(`/tv/${type}`, signal)

export const searchMedia = (query, signal) =>
  request(`/search/multi?query=${encodeURIComponent(query)}&include_adult=false`, signal)

export const getGenres = (signal, mediaType = 'movie') =>
  request(`/genre/${mediaType}/list`, signal)

export const getMoviesByGenre = (genreId, signal) =>
  request(`/discover/movie?with_genres=${encodeURIComponent(genreId)}&sort_by=popularity.desc`, signal)

export const getMediaDetails = (mediaType, mediaId, signal) =>
  request(`/${mediaType}/${mediaId}?append_to_response=videos,credits,recommendations,reviews`, signal)

export const getMovieDetails = (movieId, signal) =>
  getMediaDetails('movie', movieId, signal)
