import { useEffect, useState } from "react";

import "./DarkMode (1).css";
import Sun from "./Sun (1).svg?react";
import Moon from "./Moon (2).svg?react";

const DarkMode = () => {
    const [isDark, setIsDark] = useState(
        () => localStorage.getItem("moviespace-theme") !== "light",
    );

    useEffect(() => {
        const theme = isDark ? "dark" : "light";
        document.body.setAttribute("data-theme", theme);
        localStorage.setItem("moviespace-theme", theme);
    }, [isDark]);
    
    return (
        <div className='dark_mode'>
            <input
                className='dark_mode_input'
                type='checkbox'
                id='moviespace-theme-toggle'
                onChange={(event) => setIsDark(event.target.checked)}
                checked={isDark}
                aria-label="Toggle light and dark themes"
            />
            <label className='dark_mode_label' htmlFor='moviespace-theme-toggle'>
                <Sun />
                <Moon />
            </label>
        </div>
    );
};

export default DarkMode;
