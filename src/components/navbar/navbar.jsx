import { useState } from 'react'

import './navbar.css'
import DarkMode from '../DarkMode/DarkMode (1).jsx'

const navigation = [
    { label: 'Home', href: '#home' },
    { label: 'Browse', href: '#movies' },
    { label: 'Top 250', href: '#top-rated' },
    { label: 'Watchlist', href: '#favorites' },
    { label: 'Reviews', href: '#reviews' },
    { label: 'Lists', href: '#my-lists' },
    { label: 'Genres', href: '#genres' },
    { label: 'Random', href: '#random' },
]

const Navbar = ({
    isDetails = false,
    onHome,
    onSearch = () => {},
    onRandomMedia,
    isFavoriteCount = 0,
    sparkleTrailEnabled = false,
    onSparkleTrailToggle = () => {},
}) => {
    const [searchValue, setSearchValue] = useState('')
    const [menuOpen, setMenuOpen] = useState(false)

    const submitSearch = (event) => {
        event.preventDefault()
        onSearch(searchValue)
        setMenuOpen(false)
    }

    const handleNavigation = (event, item) => {
        setMenuOpen(false)
        setSearchValue('')

        if (item.href === '#random') {
            event.preventDefault()
            onRandomMedia?.()
            return
        }

        if (isDetails) {
            event.preventDefault()
            onHome?.()
            window.setTimeout(() => {
                document.querySelector(item.href)?.scrollIntoView({ behavior: 'smooth' })
            }, 60)
            return
        }

        onSearch('')
    }

    const handleBrandClick = (event) => {
        event.preventDefault()
        setSearchValue('')
        setMenuOpen(false)
        onHome?.()
        onSearch('')
    }

    return (
        <header className={`navbar${isDetails ? ' navbar_details' : ''}`}>
            <div className="navbar_top">
                <a href="#home" className="navbar_brand" onClick={handleBrandClick}>
                    <span className="brand_mark" aria-hidden="true">☆</span>
                    <span className="brand_copy">
                        <strong>ReelSpace</strong>
                        <small>FILM FRIENDS · SINCE '04</small>
                    </span>
                </a>

                <form className="navbar_search" onSubmit={submitSearch} role="search">
                    <label htmlFor="movie-search">Search Movies:</label>
                    <input
                        id="movie-search"
                        type="search"
                        value={searchValue}
                        onChange={(event) => setSearchValue(event.target.value)}
                        placeholder="title, actor, or vibe..."
                        aria-label="Search movies and TV shows"
                    />
                    {searchValue && (
                        <button
                            type="button"
                            className="search_clear"
                            onClick={() => {
                                setSearchValue('')
                                onSearch('')
                            }}
                            aria-label="Clear search"
                        >
                            ×
                        </button>
                    )}
                    <button className="search_submit" type="submit">Search</button>
                </form>

                <div className="navbar_actions">
                    <a className="favorites_nav" href={isDetails ? '#home' : '#favorites'} onClick={(event) => {
                        if (isDetails) {
                            event.preventDefault()
                            onHome?.()
                        } else {
                            setSearchValue('')
                            onSearch('')
                        }
                    }}>
                        <span aria-hidden="true">♥</span>
                        <span className="favorites_nav_label">Watchlist</span>
                        <span className="favorites_count">{isFavoriteCount}</span>
                    </a>
                    <button
                        type="button"
                        className={`sparkle_toggle${sparkleTrailEnabled ? ' is_active' : ''}`}
                        onClick={onSparkleTrailToggle}
                        aria-pressed={sparkleTrailEnabled}
                        title="Toggle sparkle cursor trail"
                    >
                        ✦ <span>Sparkles</span>
                    </button>
                    <DarkMode />
                    <button
                        type="button"
                        className="mobile_menu_toggle"
                        onClick={() => setMenuOpen((open) => !open)}
                        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={menuOpen}
                    >
                        {menuOpen ? '×' : '☰'}
                    </button>
                </div>
            </div>

            <nav className={`navbar_links${menuOpen ? ' menu_open' : ''}`} aria-label="Main navigation">
                {navigation.map((item) => (
                    <a
                        href={item.href}
                        key={item.label}
                        onClick={(event) => handleNavigation(event, item)}
                    >
                        {item.label}
                    </a>
                ))}
            </nav>
        </header>
    )
}

export default Navbar
