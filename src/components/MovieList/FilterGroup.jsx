const FilterGroup = ({ minRating, onRatingClick, ratings }) => {
    return (
        <div className="movie_filter" role="group" aria-label="Filter by rating">
            {ratings.map((rating) => (
                <button
                    type="button"
                    className={`movie_filter_item${minRating === rating ? ' active' : ''}`}
                    key={rating}
                    onClick={() => onRatingClick(rating)}
                    aria-pressed={minRating === rating}
                >
                    {rating}+ <span aria-hidden="true">★</span>
                </button>
            ))}
        </div>
    )
}

export default FilterGroup;





